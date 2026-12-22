package com.rathinam.toastmasters.modules.site.service;

import com.rathinam.toastmasters.common.exception.ResourceNotFoundException;
import com.rathinam.toastmasters.common.exception.TooManyRequestsException;
import com.rathinam.toastmasters.config.security.UserRateLimiter;
import com.rathinam.toastmasters.modules.notification.entity.NotificationType;
import com.rathinam.toastmasters.modules.notification.service.NotificationService;
import com.rathinam.toastmasters.modules.site.dto.SiteDtos.*;
import com.rathinam.toastmasters.modules.site.entity.ContactEnquiryEntity;
import com.rathinam.toastmasters.modules.site.entity.EmailDelivery;
import com.rathinam.toastmasters.modules.site.mail.EnquiryEmails;
import com.rathinam.toastmasters.modules.site.entity.EnquiryStatus;
import com.rathinam.toastmasters.modules.site.entity.GuestRegistrationEntity;
import com.rathinam.toastmasters.modules.site.repository.ContactEnquiryRepository;
import com.rathinam.toastmasters.modules.site.repository.GuestRegistrationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;

/**
 * Guest registrations and contact messages from the public website: stored, never published, and managed by officers.
 * Officers are told about each new one in the dashboard's notifications, and the club is emailed (EnquiryEmails),
 * with every delivery recorded so a failure is visible and can be resent.
 */
@Service
public class EnquiryService {

    private static final Logger log = LoggerFactory.getLogger(EnquiryService.class);
    private static final int SUBMISSIONS_PER_MINUTE = 5;

    private final GuestRegistrationRepository guests;
    private final ContactEnquiryRepository contacts;
    private final UserRateLimiter limiter;
    private final NotificationService notifications;
    private final NamedParameterJdbcTemplate jdbc;
    private final EnquiryEmails emails;

    public EnquiryService(GuestRegistrationRepository guests, ContactEnquiryRepository contacts, UserRateLimiter limiter,
                          NotificationService notifications, NamedParameterJdbcTemplate jdbc, EnquiryEmails emails) {
        this.guests = guests;
        this.contacts = contacts;
        this.limiter = limiter;
        this.notifications = notifications;
        this.jdbc = jdbc;
        this.emails = emails;
    }

    // ---------------- public submissions ----------------

    /**
     * Saves a guest registration. A repeat from the same email within a day, or a bot (the hidden "website" field is
     * filled), is accepted quietly without a second record, so the form cannot be used to probe who has registered.
     * Not one transaction on purpose: the record is committed first, and the officer notices that follow can never
     * undo it.
     */
    public void registerGuest(GuestRegistrationRequest r, String clientAddress) {
        throttle("guest", clientAddress);
        if (r.website() != null && !r.website().isBlank()) return;
        String email = r.email().strip().toLowerCase(Locale.ROOT);
        if (guests.existsByEmailIgnoreCaseAndCreatedAtAfter(email, LocalDateTime.now().minusDays(1))) return;
        GuestRegistrationEntity e = new GuestRegistrationEntity();
        e.setFullName(oneLine(r.fullName()));
        e.setEmail(email);
        e.setPhone(r.phone().strip());
        e.setDepartment(oneLine(r.department()));
        e.setYearOfStudy(oneLine(r.yearOfStudy()));
        e.setPreferredDate(r.preferredDate());
        e.setInterest(blankToNull(r.interest()));
        e.setConsentGiven(true);
        EnquiryEmails.prepare(e.getEmailDelivery());
        GuestRegistrationEntity saved = guests.save(e);
        emails.deliver(saved);
        tellOfficers("New guest registration", saved.getFullName() + " (" + saved.getDepartment() + ") would like to attend a meeting.",
                "GUEST_REGISTRATION", saved.getId());
    }

    public void contact(ContactRequest r, String clientAddress) {
        throttle("contact", clientAddress);
        if (r.website() != null && !r.website().isBlank()) return;
        String email = r.email().strip().toLowerCase(Locale.ROOT);
        String message = r.message().strip();
        if (contacts.existsByEmailIgnoreCaseAndMessageAndCreatedAtAfter(email, message, LocalDateTime.now().minusDays(1))) return;
        ContactEnquiryEntity e = new ContactEnquiryEntity();
        e.setFullName(oneLine(r.fullName()));
        e.setEmail(email);
        e.setSubject(r.subject());
        e.setMessage(message);
        EnquiryEmails.prepare(e.getEmailDelivery());
        ContactEnquiryEntity saved = contacts.save(e);
        emails.deliver(saved);
        tellOfficers("New message from the website", saved.getFullName() + " wrote about " + subjectLabel(saved.getSubject().name()) + ".",
                "CONTACT_ENQUIRY", saved.getId());
    }

    private void throttle(String form, String clientAddress) {
        if (!limiter.tryAcquire("site-form:" + form + ":" + clientAddress, SUBMISSIONS_PER_MINUTE)) {
            throw new TooManyRequestsException("Too many submissions from this connection. Please wait a minute and try again.");
        }
    }

    /** In-app notice to every enabled officer account. A failure here never loses the submission. */
    private void tellOfficers(String title, String message, String sourceType, UUID sourceId) {
        try {
            List<UUID> officers = jdbc.queryForList("""
                    SELECT m.id FROM members m JOIN accounts a ON a.id = m.account_id
                    WHERE a.is_enabled AND a.role IN ('ADMIN','PRESIDENT','OFFICER')""", Map.of(), UUID.class);
            for (UUID memberId : officers) {
                notifications.notifyMember(memberId, NotificationType.SYSTEM, title, message, null, sourceType, sourceId);
            }
        } catch (RuntimeException ex) {
            log.warn("Could not notify officers about {} {}: {}", sourceType, sourceId, ex.getMessage());
        }
    }

    // ---------------- officer management ----------------

    @Transactional(readOnly = true)
    public PublicPage<GuestRegistrationView> guestRegistrations(String q, EnquiryStatus status, LocalDate from, LocalDate to, int page, int size) {
        Page<GuestRegistrationEntity> p = guests.search(pattern(q), statuses(status), start(from), end(to), pageOf(page, size));
        return page(p, EnquiryService::view);
    }

    @Transactional(readOnly = true)
    public PublicPage<ContactEnquiryView> contactEnquiries(String q, EnquiryStatus status, LocalDate from, LocalDate to, int page, int size) {
        Page<ContactEnquiryEntity> p = contacts.search(pattern(q), statuses(status), start(from), end(to), pageOf(page, size));
        return page(p, EnquiryService::view);
    }

    /** Officers: send the notification email for a registration again, now. */
    public GuestRegistrationView resendGuestEmail(UUID id) {
        requireEmail();
        GuestRegistrationEntity e = guests.findById(id).orElseThrow(() -> new ResourceNotFoundException("The guest registration"));
        return view(emails.resend(e));
    }

    /** Officers: send the notification email for a contact message again, now. */
    public ContactEnquiryView resendContactEmail(UUID id) {
        requireEmail();
        ContactEnquiryEntity e = contacts.findById(id).orElseThrow(() -> new ResourceNotFoundException("The message"));
        return view(emails.resend(e));
    }

    public EmailSettingsView emailSettings() {
        return new EmailSettingsView(emails.configured(), emails.configured() ? emails.recipient() : null);
    }

    private void requireEmail() {
        if (!emails.configured()) {
            throw new com.rathinam.toastmasters.common.exception.BusinessRuleException(
                    "Email is not configured on the server yet (MAIL_HOST and APP_NOTIFY_EMAIL), so nothing can be sent.");
        }
    }

    @Transactional
    public GuestRegistrationView updateGuest(UUID id, EnquiryUpdate u) {
        GuestRegistrationEntity e = guests.findById(id).orElseThrow(() -> new ResourceNotFoundException("The guest registration"));
        e.setStatus(u.status());
        e.setInternalNotes(blankToNull(u.internalNotes()));
        return view(guests.save(e));
    }

    @Transactional
    public ContactEnquiryView updateContact(UUID id, EnquiryUpdate u) {
        ContactEnquiryEntity e = contacts.findById(id).orElseThrow(() -> new ResourceNotFoundException("The message"));
        e.setStatus(u.status());
        e.setInternalNotes(blankToNull(u.internalNotes()));
        return view(contacts.save(e));
    }

    @Transactional(readOnly = true)
    public String guestCsv(String q, EnquiryStatus status, LocalDate from, LocalDate to) {
        StringBuilder b = new StringBuilder("Received,Name,Email,Phone,Department,Year,Preferred date,Interest,Status,Notes\n");
        guests.search(pattern(q), statuses(status), start(from), end(to), PageRequest.of(0, 10_000)).forEach(g -> b
                .append(csv(String.valueOf(g.getCreatedAt()))).append(',').append(csv(g.getFullName())).append(',')
                .append(csv(g.getEmail())).append(',').append(csv(g.getPhone())).append(',').append(csv(g.getDepartment())).append(',')
                .append(csv(g.getYearOfStudy())).append(',').append(csv(g.getPreferredDate() == null ? "" : g.getPreferredDate().toString())).append(',')
                .append(csv(g.getInterest())).append(',').append(csv(g.getStatus().name())).append(',').append(csv(g.getInternalNotes())).append('\n'));
        return b.toString();
    }

    @Transactional(readOnly = true)
    public String contactCsv(String q, EnquiryStatus status, LocalDate from, LocalDate to) {
        StringBuilder b = new StringBuilder("Received,Name,Email,Subject,Message,Status,Notes\n");
        contacts.search(pattern(q), statuses(status), start(from), end(to), PageRequest.of(0, 10_000)).forEach(c -> b
                .append(csv(String.valueOf(c.getCreatedAt()))).append(',').append(csv(c.getFullName())).append(',')
                .append(csv(c.getEmail())).append(',').append(csv(subjectLabel(c.getSubject().name()))).append(',')
                .append(csv(c.getMessage())).append(',').append(csv(c.getStatus().name())).append(',').append(csv(c.getInternalNotes())).append('\n'));
        return b.toString();
    }

    public long pendingGuests() { return guests.countByStatus(EnquiryStatus.PENDING); }
    public long totalGuests() { return guests.count(); }
    public long pendingContacts() { return contacts.countByStatus(EnquiryStatus.PENDING); }
    public long totalContacts() { return contacts.count(); }

    // ---------------- helpers ----------------

    static GuestRegistrationView view(GuestRegistrationEntity g) {
        return new GuestRegistrationView(g.getId(), g.getFullName(), g.getEmail(), g.getPhone(), g.getDepartment(), g.getYearOfStudy(),
                g.getPreferredDate(), g.getInterest(), g.getStatus(), g.getInternalNotes(), g.getCreatedAt(), email(g.getEmailDelivery()));
    }

    static ContactEnquiryView view(ContactEnquiryEntity c) {
        return new ContactEnquiryView(c.getId(), c.getFullName(), c.getEmail(), c.getSubject(), c.getMessage(), c.getStatus(),
                c.getInternalNotes(), c.getCreatedAt(), email(c.getEmailDelivery()));
    }

    static EmailDeliveryView email(EmailDelivery d) {
        return new EmailDeliveryView(d.getStatus(), d.getAttempts(), d.getLastError(), d.getSentAt(), d.getNextAttemptAt());
    }

    private static <E, V> PublicPage<V> page(Page<E> p, Function<E, V> map) {
        return new PublicPage<>(p.getContent().stream().map(map).toList(), p.getNumber(), p.getSize(), p.getTotalElements(), p.isLast());
    }

    private static PageRequest pageOf(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }

    private static String pattern(String q) {
        return q == null || q.isBlank() ? "%" : "%" + PublicSiteService.likeEscape(q.strip().toLowerCase(Locale.ROOT)) + "%";
    }

    private static Collection<EnquiryStatus> statuses(EnquiryStatus s) {
        return s == null ? EnumSet.allOf(EnquiryStatus.class) : EnumSet.of(s);
    }

    private static LocalDateTime start(LocalDate from) {
        return (from == null ? LocalDate.of(2000, 1, 1) : from).atStartOfDay();
    }

    private static LocalDateTime end(LocalDate to) {
        return (to == null ? LocalDate.of(2999, 12, 31) : to.plusDays(1)).atStartOfDay();
    }

    /** Single-line fields (names, department, year) are kept on one line: line breaks and tabs become spaces. */
    static String oneLine(String s) { return s == null ? null : s.replaceAll("\\s+", " ").strip(); }

    static String subjectLabel(String subject) {
        return switch (subject) {
            case "GENERAL" -> "a general enquiry";
            case "MEMBERSHIP" -> "membership";
            case "MEETING_INFO" -> "meeting information";
            case "COLLABORATION" -> "an event collaboration";
            default -> "something else";
        };
    }

    /** A CSV cell. Leading = + - @ are neutralised so a spreadsheet never runs a submitted value as a formula. */
    static String csv(String v) {
        if (v == null) return "";
        String s = v;
        if (!s.isEmpty() && "=+-@\t\r".indexOf(s.charAt(0)) >= 0) s = "'" + s;
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
