package com.rathinam.toastmasters.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import com.rathinam.toastmasters.modules.account.repository.AccountRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/** The public website's API, end to end against a real database: what is public, what is not, and the officer tools. */
@ActiveProfiles("test")
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"spring.flyway.enabled=true", "spring.jpa.hibernate.ddl-auto=validate",
                "app.registration.invite-code=test-invite", "app.security.ip-requests-per-minute=1000"})
class PublicWebsiteIntegrationTest {

    static final Path STORAGE = newTempDir();

    @LocalServerPort int port;
    @Autowired TestRestTemplate rest;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired ObjectMapper json;

    static Path newTempDir() {
        try { return Files.createTempDirectory("tm-site-test"); } catch (Exception e) { throw new IllegalStateException(e); }
    }

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv().getOrDefault("TEST_DB_URL", "jdbc:postgresql://127.0.0.1:5433/rathinam_test"));
        registry.add("spring.datasource.username", () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "rathinam_admin"));
        registry.add("spring.datasource.password", () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", "unset"));
        registry.add("app.storage.dir", STORAGE::toString);
    }

    @BeforeAll
    static void databaseMustBeReachable() {
        String url = System.getenv().getOrDefault("TEST_DB_URL", "jdbc:postgresql://127.0.0.1:5433/rathinam_test");
        String hostPort = url.replaceAll("^jdbc:postgresql://", "").replaceAll("/.*$", "");
        String host = hostPort.contains(":") ? hostPort.split(":")[0] : hostPort;
        int p = hostPort.contains(":") ? Integer.parseInt(hostPort.split(":")[1]) : 5432;
        boolean up;
        try (Socket s = new Socket()) { s.connect(new InetSocketAddress(host, p), 500); up = true; } catch (Exception e) { up = false; }
        assumeTrue(up, "No test database on " + hostPort + "; skipping");
    }

    private String url(String path) { return "http://localhost:" + port + "/api/v1" + path; }

    private JsonNode call(HttpMethod method, String path, Object body, String token, int expected) throws Exception {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) h.setBearerAuth(token);
        ResponseEntity<String> r = rest.exchange(url(path), method, new HttpEntity<>(body, h), String.class);
        assertEquals(expected, r.getStatusCode().value(), method + " " + path + " -> " + r.getBody());
        return r.getBody() == null || r.getBody().isBlank() ? json.createObjectNode() : json.readTree(r.getBody()).path("data");
    }

    private JsonNode upload(String path, MultiValueMap<String, Object> parts, String token, int expected) throws Exception {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.MULTIPART_FORM_DATA);
        if (token != null) h.setBearerAuth(token);
        ResponseEntity<String> r = rest.exchange(url(path), HttpMethod.POST, new HttpEntity<>(parts, h), String.class);
        assertEquals(expected, r.getStatusCode().value(), "POST " + path + " -> " + r.getBody());
        return json.readTree(r.getBody()).path("data");
    }

    private static ByteArrayResource file(String name, byte[] bytes) {
        return new ByteArrayResource(bytes) { @Override public String getFilename() { return name; } };
    }

    private static byte[] png() {
        byte[] b = new byte[64];
        byte[] sig = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        System.arraycopy(sig, 0, b, 0, sig.length);
        return b;
    }

    private String token(AccountRole role, String run) throws Exception {
        AccountEntity a = new AccountEntity();
        a.setEmail("site." + role.name().toLowerCase() + "." + run + "@club.org");
        a.setPasswordHash(encoder.encode("SitePass12345"));
        a.setRole(role);
        a.setEnabled(true);
        accounts.save(a);
        return call(HttpMethod.POST, "/auth/login", Map.of("email", a.getEmail(), "password", "SitePass12345"), null, 200).path("token").asText();
    }

    private static boolean anyMatch(JsonNode items, String field, String value) {
        for (JsonNode n : items) if (value.equals(n.path(field).asText())) return true;
        return false;
    }

    @Test
    void publicWebsiteShowsOnlyPublishedRecordsAndOfficersManageIt() throws Exception {
        String run = UUID.randomUUID().toString().substring(0, 8);
        String officer = token(AccountRole.OFFICER, run);
        String memberEmail = "site.member." + run + "@club.org";
        call(HttpMethod.POST, "/auth/register", Map.of("firstName", "Site", "lastName", "Member" + run, "email", memberEmail,
                "password", "Member12345", "inviteCode", "test-invite"), null, 201);
        String member = call(HttpMethod.POST, "/auth/login", Map.of("email", memberEmail, "password", "Member12345"), null, 200).path("token").asText();

        // ---- the admin API is for officers only ----
        call(HttpMethod.GET, "/site/admin/overview", null, null, 401);
        call(HttpMethod.GET, "/site/admin/overview", null, member, 403);
        call(HttpMethod.GET, "/site/admin/overview", null, officer, 200);
        call(HttpMethod.GET, "/site/admin/guest-registrations", null, member, 403);

        // ---- the public API needs no account, but its private neighbours still do ----
        call(HttpMethod.GET, "/public/settings", null, null, 200);
        call(HttpMethod.GET, "/public/meetings", null, null, 200);
        call(HttpMethod.GET, "/meetings", null, null, 401);
        call(HttpMethod.GET, "/members", null, null, 401);
        call(HttpMethod.POST, "/public/meetings", Map.of(), null, 401);

        // ---- a meeting stays private until published ----
        // Wide range: the test database keeps meetings from earlier runs, and numbers must be unique.
        int number = 200_000 + new Random().nextInt(800_000);
        OffsetDateTime next = OffsetDateTime.now(ZoneOffset.UTC).plusDays(5).withNano(0);
        JsonNode created = call(HttpMethod.POST, "/meetings", Map.of("meetingNumber", number, "meetingStart", next.toString(),
                "theme", "Voices of Tomorrow " + run, "meetingType", "REGULAR", "location", "Seminar Hall",
                "meetingUrl", "https://meet.example.org/private-" + run), officer, 201);
        String meetingId = created.path("id").asText();
        assertFalse(anyMatch(call(HttpMethod.GET, "/public/meetings?filter=upcoming&size=48", null, null, 200).path("items"), "theme", "Voices of Tomorrow " + run));

        call(HttpMethod.PUT, "/site/admin/meetings/" + meetingId + "/publication", Map.of("published", true, "highlights", "Three speeches"), member, 403);
        call(HttpMethod.PUT, "/site/admin/meetings/" + meetingId + "/publication",
                Map.of("published", true, "highlights", "Three speeches", "announcements", "", "specialGuests", ""), officer, 200);
        JsonNode upcoming = call(HttpMethod.GET, "/public/meetings?filter=upcoming&q=" + run + "&size=48", null, null, 200).path("items");
        assertEquals(1, upcoming.size());
        JsonNode pub = upcoming.get(0);
        assertTrue(pub.path("upcoming").asBoolean());
        assertEquals("Seminar Hall", pub.path("venue").asText());
        String slug = pub.path("slug").asText();
        assertTrue(slug.contains("meeting-" + number), slug);
        assertFalse(pub.toString().contains("meet.example.org"), "the online meeting link is never public");
        assertEquals("Three speeches", call(HttpMethod.GET, "/public/meetings/" + slug, null, null, 200).path("highlights").asText());
        assertFalse(anyMatch(call(HttpMethod.GET, "/public/meetings?filter=past&q=" + run, null, null, 200).path("items"), "slug", slug));
        assertTrue(call(HttpMethod.GET, "/public/meetings/next", null, null, 200).path("upcoming").asBoolean());

        // ---- an album linked to the meeting: one pair of records, private until published ----
        JsonNode album = call(HttpMethod.POST, "/archive/meetings", Map.of("title", "Voices of Tomorrow " + run,
                "meetingDate", next.toLocalDate().toString()), officer, 201);
        String albumId = album.path("id").asText();
        call(HttpMethod.PUT, "/site/admin/albums/" + albumId + "/publication", Map.of("published", true, "category", "MEETING", "meetingId", meetingId), officer, 409); // no photos yet
        MultiValueMap<String, Object> photos = new LinkedMultiValueMap<>();
        photos.add("files", file("a.png", png()));
        photos.add("files", file("b.png", png()));
        photos.add("meetingId", albumId);
        JsonNode added = upload("/gallery/images", photos, officer, 201);
        String first = added.get(0).path("id").asText();
        String second = added.get(1).path("id").asText();
        call(HttpMethod.PUT, "/site/admin/albums/" + albumId + "/publication", Map.of("published", true, "category", "NOT_A_CATEGORY"), officer, 400);
        call(HttpMethod.PUT, "/site/admin/albums/" + albumId + "/publication", Map.of("published", true, "category", "MEETING", "meetingId", meetingId), officer, 200);
        call(HttpMethod.PUT, "/site/admin/albums/" + albumId + "/order", Map.of("imageIds", List.of(second, first)), officer, 200);
        JsonNode ordered = call(HttpMethod.GET, "/site/admin/albums/" + albumId + "/images", null, officer, 200);
        assertEquals(second, ordered.get(0).path("id").asText(), "officers see the website order");
        call(HttpMethod.GET, "/site/admin/albums/" + albumId + "/images", null, member, 403);

        JsonNode albums = call(HttpMethod.GET, "/public/albums?category=MEETING&size=48", null, null, 200).path("items");
        String albumSlug = null;
        for (JsonNode a : albums) if (a.path("title").asText().equals("Voices of Tomorrow " + run)) albumSlug = a.path("slug").asText();
        assertNotNull(albumSlug);
        JsonNode albumDetail = call(HttpMethod.GET, "/public/albums/" + albumSlug, null, null, 200);
        assertEquals(2, albumDetail.path("photos").size());
        assertEquals(second, albumDetail.path("photos").get(0).path("id").asText(), "the chosen order is kept");
        assertEquals(slug, albumDetail.path("album").path("meetingSlug").asText());
        assertEquals(albumSlug, call(HttpMethod.GET, "/public/meetings/" + slug, null, null, 200).path("meeting").path("albumSlug").asText());
        assertEquals(2, call(HttpMethod.GET, "/public/meetings/" + slug, null, null, 200).path("photos").size());
        assertTrue(anyMatch(call(HttpMethod.GET, "/public/photos/latest?limit=12", null, null, 200), "albumSlug", albumSlug));

        call(HttpMethod.PUT, "/site/admin/albums/" + albumId + "/publication", Map.of("published", false, "category", "MEETING", "meetingId", meetingId), officer, 200);
        call(HttpMethod.GET, "/public/albums/" + albumSlug, null, null, 404);
        call(HttpMethod.PUT, "/site/admin/meetings/" + meetingId + "/publication", Map.of("published", false), officer, 200);
        call(HttpMethod.GET, "/public/meetings/" + slug, null, null, 404);

        // ---- settings appear only once verified, and are checked ----
        call(HttpMethod.PUT, "/site/admin/settings/contact.email", Map.of("value", "not-an-email", "verified", true), officer, 409);
        call(HttpMethod.PUT, "/site/admin/settings/no.such.key", Map.of("value", "x", "verified", true), officer, 409);
        call(HttpMethod.PUT, "/site/admin/settings/social.instagram", Map.of("value", "http://insecure.example", "verified", true), officer, 409);
        call(HttpMethod.PUT, "/site/admin/settings/meetings.venue", Map.of("value", "Room " + run, "verified", false), officer, 200);
        assertTrue(call(HttpMethod.GET, "/public/settings", null, null, 200).path("values").path("meetings.venue").isMissingNode()
                || !call(HttpMethod.GET, "/public/settings", null, null, 200).path("values").path("meetings.venue").asText().equals("Room " + run));
        call(HttpMethod.PUT, "/site/admin/settings/meetings.venue", Map.of("value", "Room " + run, "verified", true), officer, 200);
        assertEquals("Room " + run, call(HttpMethod.GET, "/public/settings", null, null, 200).path("values").path("meetings.venue").asText());
        call(HttpMethod.PUT, "/site/admin/settings/faq", Map.of("value", "[{\"q\":\"Is it free?\",\"a\":\"Ask the club.\"}]", "verified", true), officer, 200);
        call(HttpMethod.PUT, "/site/admin/settings/faq", Map.of("value", "[{\"q\":\"Missing answer\"}]", "verified", true), officer, 409);

        // ---- statistics stay hidden until the club switches them on ----
        call(HttpMethod.PUT, "/site/admin/settings/stats.enabled", Map.of("value", "false", "verified", true), officer, 200);
        assertTrue(call(HttpMethod.GET, "/public/stats", null, null, 200).isNull());

        // ---- executive council: terms, profiles, photographs, archive ----
        JsonNode oldTerm = call(HttpMethod.POST, "/site/admin/terms", Map.of("label", "Old " + run, "current", true,
                "presidentMessagePublished", false), officer, 201);
        JsonNode newTerm = call(HttpMethod.POST, "/site/admin/terms", Map.of("label", "New " + run, "current", true,
                "presidentMessage", "Every meeting is a chance to grow.", "presidentMessagePublished", true), officer, 201);
        call(HttpMethod.POST, "/site/admin/terms", Map.of("label", "new " + run), officer, 409); // labels are unique
        JsonNode terms = call(HttpMethod.GET, "/site/admin/terms", null, officer, 200);
        int currents = 0;
        for (JsonNode t : terms) if (t.path("current").asBoolean()) currents++;
        assertEquals(1, currents, "only one term is current");

        JsonNode president = call(HttpMethod.POST, "/site/admin/council/members", Map.of("termId", newTerm.path("id").asText(),
                "position", "PRESIDENT", "fullName", "Test President " + run, "published", true, "sortOrder", 0,
                "linkedinUrl", "https://www.linkedin.com/in/test-" + run), officer, 201);
        call(HttpMethod.POST, "/site/admin/council/members", Map.of("termId", newTerm.path("id").asText(),
                "position", "TREASURER", "fullName", "Hidden Treasurer " + run, "published", false, "sortOrder", 0), officer, 201);
        call(HttpMethod.POST, "/site/admin/council/members", Map.of("termId", newTerm.path("id").asText(),
                "position", "PRESIDENT", "fullName", "Bad Link", "published", true, "sortOrder", 0, "linkedinUrl", "javascript:alert(1)"), officer, 400);
        call(HttpMethod.POST, "/site/admin/council/members", Map.of("termId", oldTerm.path("id").asText(),
                "position", "SECRETARY", "fullName", "Past Secretary " + run, "published", true, "sortOrder", 0), officer, 201);
        MultiValueMap<String, Object> portrait = new LinkedMultiValueMap<>();
        portrait.add("file", file("p.png", png()));
        upload("/site/admin/council/members/" + president.path("id").asText() + "/photo", portrait, officer, 200);

        JsonNode council = call(HttpMethod.GET, "/public/council", null, null, 200);
        assertEquals("New " + run, council.path("term").path("label").asText());
        assertEquals("Every meeting is a chance to grow.", council.path("presidentMessage").asText());
        assertEquals(1, council.path("members").size(), "unpublished profiles stay private");
        assertEquals("President", council.path("members").get(0).path("positionTitle").asText());
        String photoUrl = council.path("members").get(0).path("photoUrl").asText();
        assertEquals(200, rest.getForEntity(url(photoUrl), byte[].class).getStatusCode().value());
        boolean archived = false;
        for (JsonNode t : call(HttpMethod.GET, "/public/council/past", null, null, 200)) {
            if (t.path("term").path("label").asText().equals("Old " + run)) archived = t.path("members").size() == 1;
        }
        assertTrue(archived, "the previous term moved to the archive");

        // ---- public forms: validated, stored, never public, managed by officers ----
        Map<String, Object> guest = new HashMap<>(Map.of("fullName", "Guest " + run, "email", "guest." + run + "@example.org",
                "phone", "+91 98765 43210", "department", "Computer Science", "yearOfStudy", "Second year", "consent", true));
        Map<String, Object> noConsent = new HashMap<>(guest);
        noConsent.put("consent", false);
        call(HttpMethod.POST, "/public/guest-registrations", noConsent, null, 400);
        Map<String, Object> badEmail = new HashMap<>(guest);
        badEmail.put("email", "nope");
        call(HttpMethod.POST, "/public/guest-registrations", badEmail, null, 400);
        call(HttpMethod.POST, "/public/guest-registrations", guest, null, 201);
        call(HttpMethod.POST, "/public/guest-registrations", guest, null, 201); // a repeat is accepted but not stored twice
        Map<String, Object> bot = new HashMap<>(guest);
        bot.put("email", "bot." + run + "@example.org");
        bot.put("website", "https://spam.example");
        call(HttpMethod.POST, "/public/guest-registrations", bot, null, 201);
        JsonNode stored = call(HttpMethod.GET, "/site/admin/guest-registrations?q=" + run, null, officer, 200);
        assertEquals(1, stored.path("total").asInt(), "one record: no duplicate, no bot");
        String guestId = stored.path("items").get(0).path("id").asText();
        call(HttpMethod.GET, "/public/guest-registrations", null, null, 405); // there is no public way to list them
        JsonNode updated = call(HttpMethod.PATCH, "/site/admin/guest-registrations/" + guestId,
                Map.of("status", "CONTACTED", "internalNotes", "Called on Monday"), officer, 200);
        assertEquals("CONTACTED", updated.path("status").asText());
        assertEquals(0, call(HttpMethod.GET, "/site/admin/guest-registrations?q=" + run + "&status=PENDING", null, officer, 200).path("total").asInt());

        call(HttpMethod.POST, "/public/contact-enquiries", Map.of("fullName", "Writer " + run, "email", "w." + run + "@example.org",
                "subject", "COLLABORATION", "message", "Short"), null, 400);
        call(HttpMethod.POST, "/public/contact-enquiries", Map.of("fullName", "=Writer " + run, "email", "w." + run + "@example.org",
                "subject", "COLLABORATION", "message", "We would like to host a joint meeting next month."), null, 201);
        assertEquals(1, call(HttpMethod.GET, "/site/admin/contact-enquiries?q=" + run, null, officer, 200).path("total").asInt());

        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(officer);
        ResponseEntity<String> csv = rest.exchange(url("/site/admin/contact-enquiries/export?q=" + run), HttpMethod.GET, new HttpEntity<>(h), String.class);
        assertEquals(200, csv.getStatusCode().value());
        assertTrue(csv.getBody().contains("\"'=Writer " + run + "\""), "formula-looking cells are neutralised");

        // ---- overview counts come from the records ----
        JsonNode overview = call(HttpMethod.GET, "/site/admin/overview", null, officer, 200);
        assertEquals("New " + run, overview.path("currentTerm").asText());
        assertTrue(overview.path("guestTotal").asLong() >= 1);

        // ---- clean up the terms (and their profiles and photographs) ----
        call(HttpMethod.DELETE, "/site/admin/terms/" + newTerm.path("id").asText(), null, officer, 200);
        call(HttpMethod.DELETE, "/site/admin/terms/" + oldTerm.path("id").asText(), null, officer, 200);
        assertEquals(404, rest.getForEntity(url(photoUrl), byte[].class).getStatusCode().value());
    }
}
