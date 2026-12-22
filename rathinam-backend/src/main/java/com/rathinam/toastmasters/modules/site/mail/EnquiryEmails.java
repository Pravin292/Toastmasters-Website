package com.rathinam.toastmasters.modules.site.mail;

import com.rathinam.toastmasters.config.security.UserRateLimiter;
import com.rathinam.toastmasters.modules.site.entity.ContactEnquiryEntity;
import com.rathinam.toastmasters.modules.site.entity.EmailDelivery;
import com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus;
import com.rathinam.toastmasters.modules.site.entity.GuestRegistrationEntity;
import com.rathinam.toastmasters.modules.site.repository.ContactEnquiryRepository;
import com.rathinam.toastmasters.modules.site.repository.GuestRegistrationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Delivers the club's notification email for each website submission, and keeps an honest record of it.
 *
 * The submission is always saved first; email never decides whether a registration or message is kept. The first
 * attempt happens straight after saving. If it fails, the backend retries after 1 minute, 5 minutes, 30 minutes,
 * 2 hours and 12 hours, then marks it FAILED; officers see every status in the dashboard and can resend at any time.
 * While email is not configured, submissions wait as PENDING and are sent once it is (if no older than 7 days).
 * A row is claimed with a conditional update before each retry, so it is never sent twice, even by two instances.
 */
@Service
public class EnquiryEmails {

    private static final Logger log = LoggerFactory.getLogger(EnquiryEmails.class);
    private static final List<Duration> BACKOFF = List.of(Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(30),
            Duration.ofHours(2), Duration.ofHours(12));
    static final int MAX_ATTEMPTS = BACKOFF.size() + 1;
    /** The request's own attempt runs immediately; the retry job only looks at a new row after this grace period. */
    static final Duration FIRST_RETRY_GRACE = Duration.ofMinutes(2);
    private static final Duration MAX_AGE = Duration.ofDays(7);

    public enum Kind { GUEST, CONTACT }

    private final SiteMailer mailer;
    private final SiteMailProperties props;
    private final GuestRegistrationRepository guests;
    private final ContactEnquiryRepository contacts;
    private final UserRateLimiter limiter;

    public EnquiryEmails(SiteMailer mailer, SiteMailProperties props, GuestRegistrationRepository guests,
                         ContactEnquiryRepository contacts, UserRateLimiter limiter) {
        this.mailer = mailer;
        this.props = props;
        this.guests = guests;
        this.contacts = contacts;
        this.limiter = limiter;
    }

    public boolean configured() { return mailer.configured(); }

    /** Where notifications go (shown to officers so they know which inbox to watch). */
    public String recipient() { return props.notifyTo() == null ? null : props.notifyTo().strip(); }

    /** Marks a new submission as waiting for its email (call before the first save). */
    public static void prepare(EmailDelivery d) {
        d.setStatus(EmailDeliveryStatus.PENDING);
        d.setAttempts(0);
        d.setNextAttemptAt(LocalDateTime.now().plus(FIRST_RETRY_GRACE));
    }

    // ---------------- first attempt, straight after the submission is saved ----------------

    public void deliver(GuestRegistrationEntity g) {
        attempt(g.getEmailDelivery(), Kind.GUEST, g.getId(), () -> mailer.sendGuestRegistration(g));
        guests.save(g);
    }

    public void deliver(ContactEnquiryEntity c) {
        attempt(c.getEmailDelivery(), Kind.CONTACT, c.getId(), () -> mailer.sendContactEnquiry(c));
        contacts.save(c);
    }

    // ---------------- officers: send again now ----------------

    public GuestRegistrationEntity resend(GuestRegistrationEntity g) {
        g.getEmailDelivery().setStatus(EmailDeliveryStatus.PENDING);
        deliver(g);
        return g;
    }

    public ContactEnquiryEntity resend(ContactEnquiryEntity c) {
        c.getEmailDelivery().setStatus(EmailDeliveryStatus.PENDING);
        deliver(c);
        return c;
    }

    // ---------------- retries ----------------

    /** Every minute: send whatever is due (failed attempts whose wait is over, and anything waiting for configuration). */
    @Scheduled(initialDelayString = "${app.mail.retry-initial-delay-ms:30000}", fixedDelayString = "${app.mail.retry-interval-ms:60000}")
    public void retryDue() {
        if (!configured()) return;
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime since = now.minus(MAX_AGE);
        for (GuestRegistrationEntity g : guests.findDueEmails(now, since, PageRequest.of(0, 20))) {
            LocalDateTime claimedUntil = now.plusMinutes(10);
            LocalDateTime seen = g.getEmailDelivery().getNextAttemptAt();
            int claimed = seen == null ? guests.claimUnscheduledEmail(g.getId(), claimedUntil) : guests.claimEmail(g.getId(), seen, claimedUntil);
            if (claimed == 1) {
                guests.findById(g.getId()).ifPresent(this::deliver);
            }
        }
        for (ContactEnquiryEntity c : contacts.findDueEmails(now, since, PageRequest.of(0, 20))) {
            LocalDateTime claimedUntil = now.plusMinutes(10);
            LocalDateTime seen = c.getEmailDelivery().getNextAttemptAt();
            int claimed = seen == null ? contacts.claimUnscheduledEmail(c.getId(), claimedUntil) : contacts.claimEmail(c.getId(), seen, claimedUntil);
            if (claimed == 1) {
                contacts.findById(c.getId()).ifPresent(this::deliver);
            }
        }
    }

    // ---------------- one attempt ----------------

    @FunctionalInterface interface Send { void run() throws Exception; }

    private void attempt(EmailDelivery d, Kind kind, UUID id, Send send) {
        LocalDateTime now = LocalDateTime.now();
        if (!configured()) {
            d.setLastError("Email is not configured yet; it will be sent once it is.");
            d.setNextAttemptAt(now.plus(FIRST_RETRY_GRACE));
            return;
        }
        // A cap across all visitors, so a flood of submissions cannot flood the club's inbox. Deferred, not lost.
        if (!limiter.tryAcquire("site-mail", props.perMinute())) {
            d.setLastError("Deferred: more than " + props.perMinute() + " emails in a minute.");
            d.setNextAttemptAt(now.plusMinutes(1));
            return;
        }
        d.setAttempts(d.getAttempts() + 1);
        try {
            send.run();
            d.setStatus(EmailDeliveryStatus.SENT);
            d.setSentAt(now);
            d.setLastError(null);
            d.setNextAttemptAt(null);
            log.info("Website {} {}: notification email sent (attempt {})", kind, id, d.getAttempts());
        } catch (Exception ex) {
            String error = describe(ex);
            d.setLastError(error);
            if (d.getAttempts() >= MAX_ATTEMPTS) {
                d.setStatus(EmailDeliveryStatus.FAILED);
                d.setNextAttemptAt(null);
                log.warn("Website {} {}: notification email failed after {} attempts: {}", kind, id, d.getAttempts(), error);
            } else {
                d.setStatus(EmailDeliveryStatus.PENDING);
                d.setNextAttemptAt(now.plus(BACKOFF.get(Math.min(d.getAttempts() - 1, BACKOFF.size() - 1))));
                log.warn("Website {} {}: notification email attempt {} failed, will retry: {}", kind, id, d.getAttempts(), error);
            }
        }
    }

    /** A short, credential-free description of what went wrong, for officers and the logs. */
    static String describe(Throwable ex) {
        Throwable root = ex;
        while (root.getCause() != null && root.getCause() != root) root = root.getCause();
        String msg = root.getMessage() == null ? "" : root.getMessage().replaceAll("\\s+", " ").strip();
        String s = root.getClass().getSimpleName() + (msg.isEmpty() ? "" : ": " + msg);
        return s.length() > 480 ? s.substring(0, 480) + "…" : s;
    }
}
