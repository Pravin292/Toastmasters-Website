package com.rathinam.toastmasters.modules.site.mail;

import com.rathinam.toastmasters.config.security.UserRateLimiter;
import com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus;
import com.rathinam.toastmasters.modules.site.entity.EnquirySubject;
import com.rathinam.toastmasters.modules.site.entity.GuestRegistrationEntity;
import com.rathinam.toastmasters.modules.site.repository.ContactEnquiryRepository;
import com.rathinam.toastmasters.modules.site.repository.GuestRegistrationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Email behaviour that needs no mail server: switched off until configured, and the error text kept credential-free. */
class EnquiryEmailsTest {

    private static SiteMailProperties props(String host, String to) {
        return new SiteMailProperties(host, 587, "sender@example.test", "secret-value", true, false, null, null, to, null, 20);
    }

    @Test
    void withoutConfigurationNothingIsSentAndTheSubmissionWaitsAsPending() {
        SiteMailProperties p = props("", "");
        JavaMailSenderImpl sender = mock(JavaMailSenderImpl.class);
        GuestRegistrationRepository guests = mock(GuestRegistrationRepository.class);
        EnquiryEmails emails = new EnquiryEmails(new SiteMailer(sender, p), p, guests, mock(ContactEnquiryRepository.class), new UserRateLimiter());
        assertFalse(emails.configured());

        GuestRegistrationEntity g = new GuestRegistrationEntity();
        EnquiryEmails.prepare(g.getEmailDelivery());
        emails.deliver(g);

        verify(sender, never()).send(any(jakarta.mail.internet.MimeMessage.class));
        verify(guests).save(g);
        assertEquals(EmailDeliveryStatus.PENDING, g.getEmailDelivery().getStatus());
        assertEquals(0, g.getEmailDelivery().getAttempts(), "not counted as an attempt");
        assertTrue(g.getEmailDelivery().getLastError().startsWith("Email is not configured"));

        emails.retryDue(); // the retry job does nothing while email is off
        verifyNoMoreInteractions(guests);
    }

    @Test
    void configuredNeedsAServerARecipientAndASender() {
        assertTrue(props("smtp.example.test", "club@example.test").configured());
        assertFalse(props("smtp.example.test", "").configured());
        assertFalse(props(null, "club@example.test").configured());
        assertFalse(new SiteMailProperties("smtp.example.test", 587, null, null, true, false, null, null, "club@example.test", null, 20).configured(),
                "no From address");
    }

    @Test
    void subjectsMatchTheWebsiteForm() {
        assertEquals("[Website Enquiry] – General enquiry", SiteMailer.contactSubject(EnquirySubject.GENERAL));
        assertEquals("[Website Enquiry] – Meeting information", SiteMailer.contactSubject(EnquirySubject.MEETING_INFO));
        assertEquals("[Website Enquiry] – Event collaboration", SiteMailer.contactSubject(EnquirySubject.COLLABORATION));
        assertEquals("New Guest Registration – Rathinam Toastmasters Club", SiteMailer.GUEST_SUBJECT);
    }

    @Test
    void errorDescriptionsAreShortAndUseTheRootCause() {
        String d = EnquiryEmails.describe(new RuntimeException("wrapper", new IllegalStateException("535 5.7.8\n  Username and Password not accepted")));
        assertEquals("IllegalStateException: 535 5.7.8 Username and Password not accepted", d);
        assertTrue(EnquiryEmails.describe(new RuntimeException("x".repeat(900))).length() <= 481);
    }
}
