package com.rathinam.toastmasters.modules.site.mail;

import com.rathinam.toastmasters.modules.site.entity.ContactEnquiryEntity;
import com.rathinam.toastmasters.modules.site.entity.EnquirySubject;
import com.rathinam.toastmasters.modules.site.entity.GuestRegistrationEntity;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Writes and sends the club's notification emails for the public website's forms: an HTML message with a plain-text
 * alternative. Everything a visitor typed is HTML-escaped, and nothing they typed goes into a header except their
 * validated email address (as Reply-To, so the club can answer directly). Throws on any failure; the caller records it.
 */
@Component
public class SiteMailer {

    public static final String GUEST_SUBJECT = "New Guest Registration – Rathinam Toastmasters Club";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("d MMMM yyyy, h:mm a", Locale.ENGLISH);

    private final JavaMailSenderImpl sender;
    private final SiteMailProperties props;

    public SiteMailer(JavaMailSenderImpl siteMailSender, SiteMailProperties props) {
        this.sender = siteMailSender;
        this.props = props;
    }

    public boolean configured() { return props.configured(); }

    /** The website's subject choices, as the visitor saw them in the form. */
    public static String subjectTitle(EnquirySubject s) {
        return switch (s) {
            case GENERAL -> "General enquiry";
            case MEMBERSHIP -> "Membership";
            case MEETING_INFO -> "Meeting information";
            case COLLABORATION -> "Event collaboration";
            case OTHER -> "Other";
        };
    }

    public static String contactSubject(EnquirySubject s) { return "[Website Enquiry] – " + subjectTitle(s); }

    public void sendGuestRegistration(GuestRegistrationEntity g) throws Exception {
        List<String[]> rows = new ArrayList<>();
        rows.add(new String[]{"Full name", g.getFullName()});
        rows.add(new String[]{"Email address", g.getEmail()});
        rows.add(new String[]{"Phone number", g.getPhone()});
        rows.add(new String[]{"Department", g.getDepartment()});
        rows.add(new String[]{"Year of study", g.getYearOfStudy()});
        rows.add(new String[]{"Preferred meeting date", g.getPreferredDate() == null ? "Not specified" : date(g.getPreferredDate())});
        if (g.getInterest() != null && !g.getInterest().isBlank()) rows.add(new String[]{"What interests them", g.getInterest()});
        rows.add(new String[]{"Submitted", when(g.getCreatedAt())});
        send(GUEST_SUBJECT, "New guest registration",
                g.getFullName() + " would like to attend a Rathinam Toastmasters meeting as a guest.",
                rows, null, g.getEmail(), g.getFullName(),
                "Reply to this email to contact " + g.getFullName() + " directly. The registration is also in the dashboard under Public Website → Guest registrations.");
    }

    public void sendContactEnquiry(ContactEnquiryEntity c) throws Exception {
        List<String[]> rows = new ArrayList<>();
        rows.add(new String[]{"Full name", c.getFullName()});
        rows.add(new String[]{"Email address", c.getEmail()});
        rows.add(new String[]{"Subject", subjectTitle(c.getSubject())});
        rows.add(new String[]{"Submitted", when(c.getCreatedAt())});
        send(contactSubject(c.getSubject()), "New message from the website",
                c.getFullName() + " sent a message through the Contact form.",
                rows, c.getMessage(), c.getEmail(), c.getFullName(),
                "Reply to this email to answer " + c.getFullName() + " directly. The message is also in the dashboard under Public Website → Messages.");
    }

    private void send(String subject, String heading, String intro, List<String[]> rows, String message,
                      String replyTo, String replyName, String footer) throws Exception {
        if (!configured()) throw new IllegalStateException("Email is not configured (MAIL_HOST and APP_NOTIFY_EMAIL)");
        MimeMessage mime = sender.createMimeMessage();
        MimeMessageHelper m = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
        m.setFrom(new InternetAddress(props.sender(), props.displayName(), StandardCharsets.UTF_8.name()));
        m.setTo(InternetAddress.parse(props.notifyTo(), true));
        // The visitor's address was validated on submission; parse strictly again, and keep their name out of raw headers.
        InternetAddress reply = new InternetAddress(replyTo, true);
        reply.setPersonal(oneLine(replyName), StandardCharsets.UTF_8.name());
        m.setReplyTo(reply);
        m.setSubject(subject);
        m.setText(text(heading, intro, rows, message, footer), html(heading, intro, rows, message, footer));
        mime.addHeader("X-Auto-Response-Suppress", "All");
        sender.send(mime);
    }

    // ---------------- templates ----------------

    static String html(String heading, String intro, List<String[]> rows, String message, String footer) {
        StringBuilder b = new StringBuilder();
        b.append("<!doctype html><html><body style=\"margin:0;padding:0;background:#f4efe6;\">")
         .append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f4efe6;padding:24px 12px;\"><tr><td align=\"center\">")
         .append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:600px;background:#ffffff;border-radius:6px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#1f1a17;\">")
         .append("<tr><td style=\"background:#772432;padding:20px 28px;color:#ffffff;font-size:13px;letter-spacing:0.02em;\">Rathinam Toastmasters Club · Website</td></tr>")
         .append("<tr><td style=\"padding:28px 28px 8px;\"><h1 style=\"margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;color:#1f1a17;\">")
         .append(esc(heading)).append("</h1><p style=\"margin:0;font-size:15px;line-height:1.5;color:#4a423c;\">").append(esc(intro)).append("</p></td></tr>")
         .append("<tr><td style=\"padding:16px 28px;\"><table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"border-collapse:collapse;font-size:15px;\">");
        for (String[] r : rows) {
            b.append("<tr><td style=\"padding:10px 12px 10px 0;border-top:1px solid #e6dfd3;color:#6b625b;width:38%;vertical-align:top;\">").append(esc(r[0]))
             .append("</td><td style=\"padding:10px 0;border-top:1px solid #e6dfd3;color:#1f1a17;vertical-align:top;\">").append(escLines(r[1])).append("</td></tr>");
        }
        b.append("</table></td></tr>");
        if (message != null) {
            b.append("<tr><td style=\"padding:8px 28px 16px;\"><p style=\"margin:0 0 8px;font-size:13px;color:#6b625b;\">Message</p>")
             .append("<div style=\"padding:16px;background:#f8f3e9;border-left:3px solid #004165;font-size:15px;line-height:1.6;color:#1f1a17;\">")
             .append(escLines(message)).append("</div></td></tr>");
        }
        b.append("<tr><td style=\"padding:8px 28px 28px;font-size:13px;line-height:1.5;color:#6b625b;\">").append(esc(footer)).append("</td></tr>")
         .append("</table></td></tr></table></body></html>");
        return b.toString();
    }

    static String text(String heading, String intro, List<String[]> rows, String message, String footer) {
        StringBuilder b = new StringBuilder(heading).append("\n\n").append(intro).append("\n\n");
        for (String[] r : rows) b.append(r[0]).append(": ").append(r[1]).append('\n');
        if (message != null) b.append("\nMessage:\n").append(message).append('\n');
        return b.append('\n').append(footer).append('\n').toString();
    }

    private static String esc(String s) { return s == null ? "" : HtmlUtils.htmlEscape(s, StandardCharsets.UTF_8.name()); }

    private static String escLines(String s) { return esc(s).replace("\r\n", "\n").replace("\n", "<br>"); }

    private static String oneLine(String s) { return s == null ? null : s.replaceAll("[\\r\\n\\t]+", " ").strip(); }

    private static String date(LocalDate d) { return DATE.format(d); }

    /** The submission time, shown in the club's time zone (Asia/Kolkata unless APP_TIME_ZONE says otherwise). */
    private String when(LocalDateTime t) {
        if (t == null) return "Just now";
        ZoneId zone = ZoneId.of(props.zone());
        return WHEN.format(t.atZone(ZoneId.systemDefault()).withZoneSameInstant(zone)) + " (" + zone.getId() + ")";
    }
}
