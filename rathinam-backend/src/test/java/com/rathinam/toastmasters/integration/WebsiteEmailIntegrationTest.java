package com.rathinam.toastmasters.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import com.rathinam.toastmasters.modules.account.repository.AccountRepository;
import com.rathinam.toastmasters.modules.site.mail.EnquiryEmails;
import com.rathinam.toastmasters.modules.site.repository.GuestRegistrationRepository;
import com.rathinam.toastmasters.support.FakeSmtpServer;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.ByteArrayInputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Email for the public website's forms, end to end: a real HTTP submission, the real database and a real SMTP
 * conversation with a stand-in mail server. Checks the message itself (recipient, subject, Reply-To, escaping, no
 * header injection), the recorded delivery status, failures and retries (never sent twice), officer resend, and that
 * none of it is visible without an officer's sign-in.
 */
@ActiveProfiles("test")
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"spring.flyway.enabled=true", "spring.jpa.hibernate.ddl-auto=validate",
                "app.security.ip-requests-per-minute=1000",
                // the retry job is driven by the test itself
                "app.mail.retry-initial-delay-ms=3600000", "app.mail.retry-interval-ms=3600000",
                "app.mail.starttls=false", "app.mail.notify-to=club.inbox@example.test",
                "app.mail.from=website@example.test", "app.mail.max-per-minute=1000"})
class WebsiteEmailIntegrationTest {

    static final FakeSmtpServer SMTP = start();

    @LocalServerPort int port;
    @Autowired TestRestTemplate rest;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired ObjectMapper json;
    @Autowired EnquiryEmails emails;
    @Autowired GuestRegistrationRepository guests;

    static FakeSmtpServer start() {
        try { return new FakeSmtpServer(); } catch (Exception e) { throw new IllegalStateException(e); }
    }

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv().getOrDefault("TEST_DB_URL", "jdbc:postgresql://127.0.0.1:5433/rathinam_test"));
        registry.add("spring.datasource.username", () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "rathinam_admin"));
        registry.add("spring.datasource.password", () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", "unset"));
        registry.add("app.mail.host", () -> "127.0.0.1");
        registry.add("app.mail.port", SMTP::port);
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

    @AfterAll
    static void stop() throws Exception { SMTP.close(); }

    @BeforeEach
    void fresh() {
        SMTP.clear();
        SMTP.reject(false);
    }

    // ---------------- helpers ----------------

    private String url(String path) { return "http://localhost:" + port + "/api/v1" + path; }

    private JsonNode call(HttpMethod method, String path, Object body, String token, int expected) throws Exception {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) h.setBearerAuth(token);
        ResponseEntity<String> r = rest.exchange(url(path), method, new HttpEntity<>(body, h), String.class);
        assertEquals(expected, r.getStatusCode().value(), method + " " + path + " -> " + r.getBody());
        return r.getBody() == null || r.getBody().isBlank() ? json.createObjectNode() : json.readTree(r.getBody());
    }

    private String officer(String run) throws Exception {
        AccountEntity a = new AccountEntity();
        a.setEmail("mail.officer." + run + "@club.org");
        a.setPasswordHash(encoder.encode("MailPass12345"));
        a.setRole(AccountRole.OFFICER);
        a.setEnabled(true);
        accounts.save(a);
        return call(HttpMethod.POST, "/auth/login", Map.of("email", a.getEmail(), "password", "MailPass12345"), null, 200)
                .path("data").path("token").asText();
    }

    private static String run() { return UUID.randomUUID().toString().substring(0, 8); }

    private static Map<String, Object> guest(String run, String name) {
        return new HashMap<>(Map.of("fullName", name, "email", "guest." + run + "@example.org", "phone", "+91 98765 43210",
                "department", "Computer Science", "yearOfStudy", "Second year", "consent", true,
                "preferredDate", LocalDate.now().plusDays(3).toString(), "interest", "Table Topics & feedback"));
    }

    private static MimeMessage parse(FakeSmtpServer.Received r) throws Exception {
        return new MimeMessage(Session.getInstance(new Properties()), new ByteArrayInputStream(r.raw().getBytes(StandardCharsets.UTF_8)));
    }

    private static String part(Part p, String type) throws Exception {
        if (p.isMimeType(type)) return (String) p.getContent();
        if (p.getContent() instanceof Multipart mp) {
            for (int i = 0; i < mp.getCount(); i++) {
                String s = part(mp.getBodyPart(i), type);
                if (s != null) return s;
            }
        }
        return null;
    }

    private JsonNode stored(String path, String run, String officer) throws Exception {
        JsonNode items = call(HttpMethod.GET, path + "?q=" + run, null, officer, 200).path("data").path("items");
        assertEquals(1, items.size(), "exactly one record for " + run);
        return items.get(0);
    }

    // ---------------- tests ----------------

    @Test
    void guestRegistrationEmailsTheClubWithEveryDetailAndRecordsItAsSent() throws Exception {
        String run = run();
        String officer = officer(run);
        // A name with markup and a line break: it must arrive escaped, and must not be able to add a header.
        String name = "Asha <b>" + run + "</b>\r\nBcc: attacker@example.net";
        JsonNode r = call(HttpMethod.POST, "/public/guest-registrations", guest(run, name), null, 201);
        assertTrue(r.path("success").asBoolean());

        assertEquals(1, SMTP.received().size(), "one email, to the club");
        FakeSmtpServer.Received got = SMTP.received().get(0);
        assertEquals(List.of("<club.inbox@example.test>"), got.to());
        MimeMessage m = parse(got);
        assertEquals("New Guest Registration – Rathinam Toastmasters Club", m.getSubject());
        assertEquals("guest." + run + "@example.org", ((InternetAddress) m.getReplyTo()[0]).getAddress());
        assertEquals("website@example.test", ((InternetAddress) m.getFrom()[0]).getAddress());
        assertNull(m.getHeader("Bcc"), "a submitted value never becomes a header");
        String headers = got.raw().substring(0, got.raw().indexOf("\r\n\r\n") + 2);
        assertFalse(headers.toLowerCase().contains("\r\nbcc:") || headers.toLowerCase().startsWith("bcc:"), "no injected Bcc line in the headers:\n" + headers);
        assertEquals(1, m.getAllRecipients().length, "the club is the only recipient");

        String html = part(m, "text/html");
        assertNotNull(html, "an HTML part");
        assertTrue(html.contains("Asha &lt;b&gt;" + run + "&lt;/b&gt;"), "the name is HTML-escaped");
        assertFalse(html.contains("<b>" + run), "no visitor markup in the email");
        assertTrue(html.contains("+91 98765 43210") && html.contains("Computer Science") && html.contains("Second year"));
        assertTrue(html.contains("Table Topics &amp; feedback"), "the interest, escaped");
        assertTrue(html.contains("Submitted") && html.contains("(Asia/Kolkata)"), "the submission time, in the club's time zone");
        assertNotNull(part(m, "text/plain"), "a plain-text alternative");

        JsonNode rec = stored("/site/admin/guest-registrations", run, officer);
        assertEquals("SENT", rec.path("delivery").path("status").asText());
        assertEquals(1, rec.path("delivery").path("attempts").asInt());
        assertFalse(rec.path("delivery").path("sentAt").isNull());

        // A repeat within a day is accepted but neither stored nor emailed again.
        call(HttpMethod.POST, "/public/guest-registrations", guest(run, name), null, 201);
        assertEquals(1, SMTP.received().size(), "no second email for a duplicate");
    }

    @Test
    void contactMessageEmailsTheClubWithTheSubjectAndAReplyToTheVisitor() throws Exception {
        String run = run();
        String officer = officer(run);
        String message = "Hello " + run + ",\nCould I attend on Thursday? <script>alert(1)</script>";
        call(HttpMethod.POST, "/public/contact-enquiries", Map.of("fullName", "Ravi " + run, "email", "ravi." + run + "@example.org",
                "subject", "MEMBERSHIP", "message", message), null, 201);

        assertEquals(1, SMTP.received().size());
        MimeMessage m = parse(SMTP.received().get(0));
        assertEquals("[Website Enquiry] – Membership", m.getSubject());
        assertEquals("ravi." + run + "@example.org", ((InternetAddress) m.getReplyTo()[0]).getAddress());
        String html = part(m, "text/html");
        assertTrue(html.contains("Hello " + run + ",<br>Could I attend on Thursday? &lt;script&gt;alert(1)&lt;/script&gt;"),
                "the whole message, escaped, line breaks kept");
        assertTrue(html.contains("Membership") && html.contains("Ravi " + run));
        assertEquals("SENT", stored("/site/admin/contact-enquiries", run, officer).path("delivery").path("status").asText());
    }

    @Test
    void aFailedEmailKeepsTheSubmissionIsRetriedAndIsNeverSentTwice() throws Exception {
        String run = run();
        String officer = officer(run);
        SMTP.reject(true);
        // The visitor's registration is still received and kept: the email is the club's notification, not the record.
        call(HttpMethod.POST, "/public/guest-registrations", guest(run, "Meera " + run), null, 201);
        assertEquals(0, SMTP.received().size());
        JsonNode rec = stored("/site/admin/guest-registrations", run, officer);
        assertEquals("PENDING", rec.path("delivery").path("status").asText(), "waiting for a retry");
        assertEquals(1, rec.path("delivery").path("attempts").asInt());
        assertTrue(rec.path("delivery").path("lastError").asText().contains("554"), "the server's reason is recorded");
        assertFalse(rec.path("delivery").path("nextAttemptAt").isNull(), "a retry is scheduled");

        // Not due yet: the retry job leaves it alone.
        emails.retryDue();
        assertEquals(0, SMTP.received().size());

        // The server recovers and the retry falls due: sent once, and only once, however often the job runs.
        SMTP.reject(false);
        UUID id = UUID.fromString(rec.path("id").asText());
        guests.findById(id).ifPresent(g -> { g.getEmailDelivery().setNextAttemptAt(LocalDateTime.now().minusSeconds(1)); guests.save(g); });
        emails.retryDue();
        emails.retryDue();
        assertEquals(1, SMTP.received().size(), "sent exactly once");
        JsonNode after = stored("/site/admin/guest-registrations", run, officer);
        assertEquals("SENT", after.path("delivery").path("status").asText());
        assertEquals(2, after.path("delivery").path("attempts").asInt());
        assertTrue(after.path("delivery").path("lastError").isNull());
    }

    @Test
    void afterTheLastAttemptItIsFailedAndAnOfficerCanResendIt() throws Exception {
        String run = run();
        String officer = officer(run);
        SMTP.reject(true);
        call(HttpMethod.POST, "/public/contact-enquiries", Map.of("fullName", "Kiran " + run, "email", "kiran." + run + "@example.org",
                "subject", "GENERAL", "message", "A question about meetings " + run), null, 201);
        String id = stored("/site/admin/contact-enquiries", run, officer).path("id").asText();

        // Officer resend while the server still refuses: honest about it, nothing claimed as sent.
        JsonNode refused = call(HttpMethod.POST, "/site/admin/contact-enquiries/" + id + "/resend-email", null, officer, 200);
        assertTrue(refused.path("message").asText().startsWith("The email could not be sent"));
        assertEquals("PENDING", refused.path("data").path("delivery").path("status").asText());

        // Run out the automatic attempts.
        for (int i = 0; i < 10; i++) {
            JsonNode now = stored("/site/admin/contact-enquiries", run, officer);
            if ("FAILED".equals(now.path("delivery").path("status").asText())) break;
            call(HttpMethod.POST, "/site/admin/contact-enquiries/" + id + "/resend-email", null, officer, 200);
        }
        JsonNode failed = stored("/site/admin/contact-enquiries", run, officer);
        assertEquals("FAILED", failed.path("delivery").path("status").asText());
        assertEquals(0, SMTP.received().size());

        // The server is fixed; the officer resends it.
        SMTP.reject(false);
        JsonNode sent = call(HttpMethod.POST, "/site/admin/contact-enquiries/" + id + "/resend-email", null, officer, 200);
        assertEquals("Email sent", sent.path("message").asText());
        assertEquals("SENT", sent.path("data").path("delivery").path("status").asText());
        assertEquals(1, SMTP.received().size());
    }

    @Test
    void deliveryDetailsAndResendAreForOfficersOnly() throws Exception {
        String run = run();
        String officer = officer(run);
        call(HttpMethod.GET, "/site/admin/email-settings", null, null, 401);
        call(HttpMethod.POST, "/site/admin/guest-registrations/" + UUID.randomUUID() + "/resend-email", null, null, 401);
        JsonNode settings = call(HttpMethod.GET, "/site/admin/email-settings", null, officer, 200).path("data");
        assertTrue(settings.path("configured").asBoolean());
        assertEquals("club.inbox@example.test", settings.path("recipient").asText());
        assertFalse(settings.toString().toLowerCase().contains("password"), "no credential is ever returned");

        AccountEntity member = new AccountEntity();
        member.setEmail("mail.member." + run + "@club.org");
        member.setPasswordHash(encoder.encode("MailPass12345"));
        member.setRole(AccountRole.MEMBER);
        member.setEnabled(true);
        accounts.save(member);
        String memberToken = call(HttpMethod.POST, "/auth/login", Map.of("email", member.getEmail(), "password", "MailPass12345"), null, 200)
                .path("data").path("token").asText();
        call(HttpMethod.GET, "/site/admin/email-settings", null, memberToken, 403);
    }
}
