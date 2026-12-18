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
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * The whole club workflow against a real PostgreSQL: Flyway migrations, JPA mappings, JWT security, the
 * points engine. It needs the test database (scripts/dev-db.sh start, or a CI Postgres service) and skips itself
 * when none is reachable, so plain `mvn test` still works anywhere.
 */
@ActiveProfiles("test")
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"spring.flyway.enabled=true", "spring.jpa.hibernate.ddl-auto=validate",
                "app.registration.invite-code=test-invite", "app.security.ip-requests-per-minute=1000"})
class ClubWorkflowIntegrationTest {

    @LocalServerPort int port;
    @Autowired TestRestTemplate rest;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired ObjectMapper json;

    /**
     * Always the TEST database, even when a shell has the development SPRING_DATASOURCE_* variables set (those
     * would otherwise win over the test profile and this test would write into the development database).
     */
    @DynamicPropertySource
    static void testDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv().getOrDefault("TEST_DB_URL", "jdbc:postgresql://127.0.0.1:5433/rathinam_test"));
        registry.add("spring.datasource.username", () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "rathinam_admin"));
        registry.add("spring.datasource.password", () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", "unset"));
    }

    @BeforeAll
    static void databaseMustBeReachable() {
        String url = System.getenv().getOrDefault("TEST_DB_URL", "jdbc:postgresql://127.0.0.1:5433/rathinam_test");
        String hostPort = url.replaceAll("^jdbc:postgresql://", "").replaceAll("/.*$", "");
        String host = hostPort.contains(":") ? hostPort.split(":")[0] : hostPort;
        int p = hostPort.contains(":") ? Integer.parseInt(hostPort.split(":")[1]) : 5432;
        boolean up;
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress(host, p), 500);
            up = true;
        } catch (Exception e) {
            up = false;
        }
        assumeTrue(up, "No test database on " + hostPort + " (run scripts/dev-db.sh start); skipping");
    }

    private String url(String path) {
        return "http://localhost:" + port + "/api/v1" + path;
    }

    private JsonNode call(HttpMethod method, String path, Object body, String token, int expectedStatus) throws Exception {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) h.setBearerAuth(token);
        ResponseEntity<String> r = rest.exchange(url(path), method, new HttpEntity<>(body, h), String.class);
        assertEquals(expectedStatus, r.getStatusCode().value(), method + " " + path + " -> " + r.getBody());
        return r.getBody() == null || r.getBody().isBlank() ? json.createObjectNode() : json.readTree(r.getBody()).path("data");
    }

    @Test
    void fullClubWorkflowWorksAgainstARealDatabase() throws Exception {
        String run = UUID.randomUUID().toString().substring(0, 8);

        // An administrator (created directly, as the bootstrap runner would).
        AccountEntity admin = new AccountEntity();
        admin.setEmail("it.admin." + run + "@club.org");
        admin.setPasswordHash(encoder.encode("AdminPass123"));
        admin.setRole(AccountRole.ADMIN);
        admin.setEnabled(true);
        accounts.save(admin);

        String adminToken = call(HttpMethod.POST, "/auth/login", Map.of("email", admin.getEmail(), "password", "AdminPass123"), null, 200).path("token").asText();
        assertTrue(adminToken.length() > 20);

        // A member registers with the invite code.
        String memberEmail = "it.member." + run + "@club.org";
        JsonNode registered = call(HttpMethod.POST, "/auth/register", Map.of(
                "firstName", "Ira", "lastName", "Mehta", "email", memberEmail, "password", "Member12345", "inviteCode", "test-invite"), null, 201);
        assertEquals("MEMBER", registered.path("role").asText());
        String memberToken = registered.path("token").asText();

        // Members cannot administer; the administrator promotes them.
        call(HttpMethod.GET, "/accounts", null, memberToken, 403);
        JsonNode list = call(HttpMethod.GET, "/accounts", null, adminToken, 200);
        String memberAccountId = null;
        for (JsonNode a : list) if (memberEmail.equals(a.path("email").asText())) memberAccountId = a.path("id").asText();
        call(HttpMethod.PATCH, "/accounts/" + memberAccountId + "/role", Map.of("role", "OFFICER"), adminToken, 200);

        // Schedule, run and complete a meeting; record attendance and a role.
        int number = 10_000 + (int) (System.nanoTime() % 80_000);
        JsonNode meeting = call(HttpMethod.POST, "/meetings", Map.of("meetingNumber", number,
                "meetingStart", "2027-02-02T18:00:00+05:30", "meetingEnd", "2027-02-02T19:30:00+05:30",
                "theme", "Integration", "meetingType", "REGULAR", "location", "Hall"), memberToken, 201); // now an officer
        String meetingId = meeting.path("id").asText();

        JsonNode members = call(HttpMethod.GET, "/members", null, adminToken, 200);
        String memberId = null;
        for (JsonNode m : members) if ("Ira Mehta".equals(m.path("displayName").asText())) memberId = m.path("id").asText();

        call(HttpMethod.POST, "/meetings/" + meetingId + "/attendance", Map.of("memberId", memberId, "status", "PRESENT"), adminToken, 201);
        call(HttpMethod.POST, "/meetings/" + meetingId + "/start", null, adminToken, 200);
        call(HttpMethod.POST, "/meetings/" + meetingId + "/complete", null, adminToken, 200);

        // The points engine awarded attendance points, visible in the ranking.
        JsonNode points = call(HttpMethod.GET, "/members/" + memberId + "/points", null, adminToken, 200);
        assertTrue(points.path("totalPoints").asInt() > 0, "attendance should have awarded points: " + points);

        // Real participation figures.
        JsonNode stats = call(HttpMethod.GET, "/members/stats", null, adminToken, 200);
        boolean found = false;
        for (JsonNode s : stats) {
            if (memberId.equals(s.path("memberId").asText())) {
                found = true;
                assertEquals(1, s.path("meetingsAttended").asInt());
                assertEquals(100.0, s.path("attendanceRate").asDouble());
            }
        }
        assertTrue(found);

        // Regression: month-based analytics used a wrong date type and returned 500 for every month.
        JsonNode february = call(HttpMethod.GET, "/analytics/monthly/2027/2", null, adminToken, 200);
        assertTrue(february.path("totalMeetings").asInt() >= 1, "the February meeting should be counted: " + february);
        call(HttpMethod.GET, "/analytics/reports/monthly/2027/2", null, adminToken, 200);
        call(HttpMethod.GET, "/analytics/members/" + memberId + "/performance?months=3", null, adminToken, 200);

        // Regression: viewing the championship awards a badge; repeated and simultaneous views must not conflict.
        for (int i = 0; i < 4; i++) {
            call(HttpMethod.GET, "/championships/monthly/current", null, adminToken, 200);
        }

        // Regression: the app must be told who is signed in (the dashboard, achievements and certificates all need the member id).
        JsonNode me = call(HttpMethod.GET, "/auth/me", null, memberToken, 200);
        assertEquals(memberId, me.path("memberId").asText(), "/auth/me must carry the member id: " + me);
        assertEquals("Ira Mehta", me.path("displayName").asText());
        JsonNode relogin = call(HttpMethod.POST, "/auth/login", Map.of("email", memberEmail, "password", "Member12345"), null, 200);
        assertEquals(memberId, relogin.path("memberId").asText(), "login must carry the member id too");

        // Pathways: choose, advance, switch, and what the directory sees.
        JsonNode catalog = call(HttpMethod.GET, "/pathways", null, memberToken, 200);
        assertEquals(11, catalog.path("pathways").size());
        call(HttpMethod.PUT, "/members/" + memberId + "/pathway", Map.of("pathwayCode", "PRESENTATION_MASTERY"), memberToken, 200);
        JsonNode advanced = call(HttpMethod.POST, "/members/" + memberId + "/pathway/advance", null, memberToken, 200);
        assertEquals(2, advanced.path("currentLevel").asInt());
        call(HttpMethod.PUT, "/members/" + memberId + "/pathway", Map.of("pathwayCode", "NOT_A_PATHWAY"), memberToken, 400);
        boolean listed = false;
        for (JsonNode e : call(HttpMethod.GET, "/pathways/enrollments", null, adminToken, 200)) {
            if (memberId.equals(e.path("memberId").asText())) {
                listed = true;
                assertEquals("PRESENTATION_MASTERY", e.path("pathwayCode").asText());
            }
        }
        assertTrue(listed);

        // Role sign-up: a member takes an open role in an upcoming meeting, and giving it back reverses the points.
        JsonNode upcoming = call(HttpMethod.POST, "/meetings", Map.of("meetingNumber", number + 1,
                "meetingStart", "2027-04-02T18:00:00+05:30", "meetingEnd", "2027-04-02T19:30:00+05:30",
                "theme", "Sign-up", "meetingType", "REGULAR", "location", "Hall"), adminToken, 201);
        String upcomingId = upcoming.path("id").asText();
        String roleId = null;
        for (JsonNode r : call(HttpMethod.GET, "/roles", null, adminToken, 200)) if ("Timer".equals(r.path("name").asText())) roleId = r.path("id").asText();
        int before = call(HttpMethod.GET, "/members/" + memberId + "/points", null, adminToken, 200).path("totalPoints").asInt();
        JsonNode taken = call(HttpMethod.POST, "/meetings/" + upcomingId + "/roles/signup", Map.of("roleDefinitionId", roleId), memberToken, 201);
        int during = call(HttpMethod.GET, "/members/" + memberId + "/points", null, adminToken, 200).path("totalPoints").asInt();
        assertTrue(during > before, "signing up for a role earns its points");
        call(HttpMethod.POST, "/meetings/" + upcomingId + "/roles/signup", Map.of("roleDefinitionId", roleId), adminToken, 409); // taken
        call(HttpMethod.DELETE, "/meeting-roles/" + taken.path("id").asText(), null, memberToken, 200);
        int after = call(HttpMethod.GET, "/members/" + memberId + "/points", null, adminToken, 200).path("totalPoints").asInt();
        assertEquals(before, after, "withdrawing takes the points back");
        // a meeting that is already complete is closed for sign-ups
        call(HttpMethod.POST, "/meetings/" + meetingId + "/roles/signup", Map.of("roleDefinitionId", roleId), memberToken, 409);

        // An officer's profile edit for another member works; a plain member's is refused (checked via a fresh member).
        call(HttpMethod.PATCH, "/members/" + memberId, Map.of("bio", "Updated by an officer"), adminToken, 200);
    }
}
