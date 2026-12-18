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
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.Map;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import java.nio.file.Files;
import java.nio.file.Path;

/** Gallery, meeting archives and the verified Pathways dashboard, end to end against a real database. */
@ActiveProfiles("test")
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"spring.flyway.enabled=true", "spring.jpa.hibernate.ddl-auto=validate",
                "app.registration.invite-code=test-invite", "app.security.ip-requests-per-minute=1000"})
class GalleryAndProgressIntegrationTest {

    static final Path STORAGE = newTempDir();

    @LocalServerPort int port;
    @Autowired TestRestTemplate rest;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired ObjectMapper json;

    static Path newTempDir() {
        try { return Files.createTempDirectory("tm-gallery-test"); } catch (Exception e) { throw new IllegalStateException(e); }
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

    private static ByteArrayResource file(String name, byte[] bytes) {
        return new ByteArrayResource(bytes) { @Override public String getFilename() { return name; } };
    }

    private JsonNode upload(String path, MultiValueMap<String, Object> parts, String token, int expected) throws Exception {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.MULTIPART_FORM_DATA);
        if (token != null) h.setBearerAuth(token);
        ResponseEntity<String> r = rest.exchange(url(path), HttpMethod.POST, new HttpEntity<>(parts, h), String.class);
        assertEquals(expected, r.getStatusCode().value(), "POST " + path + " -> " + r.getBody());
        return json.readTree(r.getBody()).path("data");
    }

    static byte[] png() {
        byte[] b = new byte[64];
        byte[] sig = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        System.arraycopy(sig, 0, b, 0, sig.length);
        return b;
    }

    @Test
    void galleryArchivesAndPathwayProgressWorkEndToEnd() throws Exception {
        String run = UUID.randomUUID().toString().substring(0, 8);
        AccountEntity admin = new AccountEntity();
        admin.setEmail("gp.admin." + run + "@club.org");
        admin.setPasswordHash(encoder.encode("AdminPass123"));
        admin.setRole(AccountRole.ADMIN);
        admin.setEnabled(true);
        accounts.save(admin);
        String adminToken = call(HttpMethod.POST, "/auth/login", Map.of("email", admin.getEmail(), "password", "AdminPass123"), null, 200).path("token").asText();

        String memberEmail = "gp.member." + run + "@club.org";
        call(HttpMethod.POST, "/auth/register", Map.of("firstName", "Kavya", "lastName", "Run" + run, "email", memberEmail,
                "password", "Member12345", "inviteCode", "test-invite"), null, 201);
        JsonNode login = call(HttpMethod.POST, "/auth/login", Map.of("email", memberEmail, "password", "Member12345"), null, 200);
        String memberToken = login.path("token").asText();
        String memberId = login.path("memberId").asText();
        assertFalse(memberId.isBlank());

        // ---- profile photo: a member sets their own; others cannot; it shows on /auth/me and loads without a token ----
        MultiValueMap<String, Object> photo = new LinkedMultiValueMap<>();
        photo.add("file", file("me.png", png()));
        assertTrue(call(HttpMethod.GET, "/auth/me", null, memberToken, 200).path("avatarUrl").isNull());
        String photoUrl = upload("/members/" + memberId + "/photo", photo, memberToken, 200).path("url").asText();
        assertTrue(photoUrl.startsWith("/members/" + memberId + "/photo?v="), photoUrl);
        assertEquals(photoUrl, call(HttpMethod.GET, "/auth/me", null, memberToken, 200).path("avatarUrl").asText());
        assertEquals(200, rest.getForEntity(url(photoUrl), byte[].class).getStatusCode().value());
        String otherEmail = "gp.other." + run + "@club.org";
        call(HttpMethod.POST, "/auth/register", Map.of("firstName", "Other", "lastName", "Person" + run, "email", otherEmail, "password", "Member12345", "inviteCode", "test-invite"), null, 201);
        String otherToken = call(HttpMethod.POST, "/auth/login", Map.of("email", otherEmail, "password", "Member12345"), null, 200).path("token").asText();
        upload("/members/" + memberId + "/photo", photo, otherToken, 403);
        MultiValueMap<String, Object> notImage = new LinkedMultiValueMap<>();
        notImage.add("file", file("x.png", "not an image".getBytes()));
        upload("/members/" + memberId + "/photo", notImage, memberToken, 409);
        call(HttpMethod.DELETE, "/members/" + memberId + "/photo", null, memberToken, 200);
        assertEquals(404, rest.getForEntity(url("/members/" + memberId + "/photo"), byte[].class).getStatusCode().value());

        // ---- meeting archive: a meeting with no photograph at all ----
        int number = 9000 + (int) (System.nanoTime() % 900);
        Map<String, Object> m = Map.of("title", "Club Meeting #" + number, "meetingDate", "2026-12-18", "meetingNumber", number,
                "theme", "Leadership Through Communication");
        call(HttpMethod.POST, "/archive/meetings", m, memberToken, 403);
        JsonNode meeting = call(HttpMethod.POST, "/archive/meetings", m, adminToken, 201);
        String meetingId = meeting.path("id").asText();
        assertTrue(meeting.path("coverUrl").isNull());
        call(HttpMethod.POST, "/archive/meetings", m, adminToken, 409); // the number is taken

        // ---- photographs ----
        MultiValueMap<String, Object> two = new LinkedMultiValueMap<>();
        two.add("files", file("one.png", png()));
        two.add("files", file("two.png", png()));
        two.add("meetingId", meetingId);
        two.add("caption", "Prepared speech");
        upload("/gallery/images", two, memberToken, 403);
        JsonNode added = upload("/gallery/images", two, adminToken, 201);
        assertEquals(2, added.size());
        assertEquals("2026-12-18", added.get(0).path("takenOn").asText(), "the photo takes the meeting's date");

        MultiValueMap<String, Object> fake = new LinkedMultiValueMap<>();
        fake.add("files", file("virus.jpg", "this is not an image".getBytes()));
        upload("/gallery/images", fake, adminToken, 409);

        JsonNode listed = call(HttpMethod.GET, "/gallery/images?meetingId=" + meetingId, null, memberToken, 200);
        assertEquals(2, listed.path("items").size());
        assertEquals(0, call(HttpMethod.GET, "/gallery/images?meetingId=" + meetingId + "&from=2030-01-01", null, memberToken, 200).path("items").size());

        // the picture itself loads without a token (an <img> tag cannot send one)
        String imageUrl = added.get(0).path("url").asText();
        ResponseEntity<byte[]> bytes = rest.getForEntity(url(imageUrl.replaceFirst("^/", "/")), byte[].class);
        assertEquals(200, bytes.getStatusCode().value());
        assertEquals("image/png", bytes.getHeaders().getContentType().toString());

        String imageId = added.get(0).path("id").asText();
        call(HttpMethod.PATCH, "/gallery/images/" + imageId, Map.of("caption", "Opening", "eventName", "Meeting night", "meetingId", meetingId), adminToken, 200);
        assertEquals("Opening", call(HttpMethod.GET, "/gallery/images?meetingId=" + meetingId + "&event=night", null, adminToken, 200).path("items").get(0).path("caption").asText());

        JsonNode covered = call(HttpMethod.PUT, "/archive/meetings/" + meetingId + "/cover/" + imageId, null, adminToken, 200);
        assertFalse(covered.path("coverUrl").isNull());
        MultiValueMap<String, Object> cover = new LinkedMultiValueMap<>();
        cover.add("file", file("cover.png", png()));
        assertFalse(upload("/archive/meetings/" + meetingId + "/cover", cover, adminToken, 200).path("coverUrl").isNull());

        call(HttpMethod.DELETE, "/gallery/images/" + imageId, null, memberToken, 403);
        call(HttpMethod.DELETE, "/gallery/images/" + imageId, null, adminToken, 200);
        assertEquals(404, rest.getForEntity(url(imageUrl), byte[].class).getStatusCode().value());
        JsonNode detail = call(HttpMethod.GET, "/archive/meetings/" + meetingId, null, memberToken, 200);
        assertEquals(2, detail.path("images").size()); // the other photo and the new cover

        call(HttpMethod.PUT, "/archive/meetings/" + meetingId, Map.of("title", "Renamed", "meetingDate", "2026-12-19", "meetingNumber", number), adminToken, 200);
        call(HttpMethod.DELETE, "/archive/meetings/" + meetingId, null, adminToken, 200);
        call(HttpMethod.GET, "/archive/meetings/" + meetingId, null, adminToken, 404);

        // ---- pathways progress ----
        call(HttpMethod.PUT, "/members/" + memberId + "/pathway", Map.of("pathwayCode", "DYNAMIC_LEADERSHIP"), memberToken, 200);
        JsonNode own = call(HttpMethod.GET, "/pathways/progress", null, memberToken, 200);
        assertEquals(1, own.path("members").size(), "a member sees only their own record");
        JsonNode row = own.path("members").get(0);
        assertEquals("IN_PROGRESS", row.path("levels").get(0).path("state").asText());
        assertEquals(0, row.path("completedLevels").asInt(), "nothing is verified yet");

        // a member's own claim never counts as completed
        call(HttpMethod.POST, "/members/" + memberId + "/pathway/advance", null, memberToken, 200);
        JsonNode claimed = call(HttpMethod.GET, "/pathways/progress", null, memberToken, 200).path("members").get(0);
        assertEquals("NOT_VERIFIED", claimed.path("levels").get(0).path("state").asText());
        assertEquals(0, claimed.path("completedLevels").asInt());

        call(HttpMethod.PUT, "/pathways/progress/records", Map.of("memberId", memberId, "pathwayCode", "DYNAMIC_LEADERSHIP", "level", 1, "completedOn", "2026-03-01"), memberToken, 403);
        JsonNode verified = call(HttpMethod.PUT, "/pathways/progress/records", Map.of("memberId", memberId, "pathwayCode", "DYNAMIC_LEADERSHIP", "level", 1, "completedOn", "2026-03-01"), adminToken, 200);
        assertEquals("COMPLETED", verified.path("levels").get(0).path("state").asText());
        assertEquals(1, verified.path("completedLevels").asInt());

        String csv = "Member Name,Email,Pathway,Level,Completion Date\n"
                + "Kavya Run" + run + "," + memberEmail + ",Dynamic Leadership,Level 2,10/04/2026\n"
                + "Nobody Atall,,Dynamic Leadership,1,2026-01-01\n"
                + "Kavya Run" + run + "," + memberEmail + ",Hocus Pocus,1,2026-01-01\n";
        MultiValueMap<String, Object> imp = new LinkedMultiValueMap<>();
        imp.add("file", file("report.csv", csv.getBytes()));
        upload("/pathways/progress/import", imp, memberToken, 403);
        JsonNode result = upload("/pathways/progress/import", imp, adminToken, 200);
        assertEquals(1, result.path("created").asInt());
        assertEquals(2, result.path("unmatched").size(), "people and pathways that cannot be matched are reported, never guessed");

        JsonNode again = upload("/pathways/progress/import", imp, adminToken, 200);
        assertEquals(0, again.path("created").asInt(), "importing the same report twice creates no duplicates");
        assertEquals(1, again.path("unchanged").asInt());

        String conflict = "Name,Email,Pathway,Level,Completion Date\nKavya,"+ memberEmail + ",DYNAMIC_LEADERSHIP,2,2026-05-05\n";
        MultiValueMap<String, Object> imp2 = new LinkedMultiValueMap<>();
        imp2.add("file", file("later.csv", conflict.getBytes()));
        assertEquals(1, upload("/pathways/progress/import", imp2, adminToken, 200).path("forReview").asInt());
        JsonNode flagged = call(HttpMethod.GET, "/pathways/progress", null, adminToken, 200);
        JsonNode mine = null;
        for (JsonNode r : flagged.path("members")) if (memberId.equals(r.path("memberId").asText())) mine = r;
        assertEquals("NEEDS_REVIEW", mine.path("levels").get(1).path("state").asText());
        assertTrue(flagged.path("summary").path("pendingReview").asInt() >= 1);

        JsonNode queue = call(HttpMethod.GET, "/pathways/progress/review", null, adminToken, 200);
        String recordId = null;
        for (JsonNode q : queue) if (memberId.equals(q.path("memberId").asText())) recordId = q.path("recordId").asText();
        call(HttpMethod.POST, "/pathways/progress/records/" + recordId + "/confirm", null, adminToken, 200);
        JsonNode after = call(HttpMethod.GET, "/pathways/progress", null, memberToken, 200).path("members").get(0);
        assertEquals("COMPLETED", after.path("levels").get(1).path("state").asText());
        assertEquals(2, after.path("highestCompletedLevel").asInt());

        // not the official report: stored, but never shown as completed
        String unofficial = "Name,Email,Pathway,Level\nKavya,"+ memberEmail + ",Dynamic Leadership,3\n";
        MultiValueMap<String, Object> imp3 = new LinkedMultiValueMap<>();
        imp3.add("file", file("email.csv", unofficial.getBytes()));
        imp3.add("official", "false");
        imp3.add("sourceName", "Forwarded email");
        assertEquals(1, upload("/pathways/progress/import", imp3, adminToken, 200).path("created").asInt());
        JsonNode third = call(HttpMethod.GET, "/pathways/progress", null, memberToken, 200).path("members").get(0);
        assertEquals("NOT_VERIFIED", third.path("levels").get(2).path("state").asText());
        assertEquals(2, third.path("completedLevels").asInt());
        assertTrue(call(HttpMethod.GET, "/pathways/progress/imports", null, adminToken, 200).size() >= 3);
    }
}
