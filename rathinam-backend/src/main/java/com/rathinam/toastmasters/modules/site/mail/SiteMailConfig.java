package com.rathinam.toastmasters.modules.site.mail;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.util.Properties;

/**
 * The SMTP connection for website notifications, with short timeouts so a slow mail server never holds a visitor's
 * request for long. Works with any SMTP service (Gmail with an App Password, Brevo, Resend, SES ...). Scheduling is
 * enabled for the retry job (EnquiryEmails).
 */
@Configuration
@EnableScheduling
@EnableConfigurationProperties(SiteMailProperties.class)
public class SiteMailConfig {

    @Bean
    public JavaMailSenderImpl siteMailSender(SiteMailProperties p) {
        JavaMailSenderImpl s = new JavaMailSenderImpl();
        if (p.configured()) {
            s.setHost(p.host().strip());
            s.setPort(p.port() == null ? 587 : p.port());
            if (p.username() != null && !p.username().isBlank()) {
                s.setUsername(p.username().strip());
                s.setPassword(p.password());
            }
        }
        s.setDefaultEncoding("UTF-8");
        Properties js = s.getJavaMailProperties();
        boolean auth = p.username() != null && !p.username().isBlank();
        js.put("mail.smtp.auth", String.valueOf(auth));
        js.put("mail.smtp.starttls.enable", String.valueOf(p.starttls() == null || p.starttls()));
        js.put("mail.smtp.starttls.required", String.valueOf(p.starttls() == null || p.starttls()));
        js.put("mail.smtp.ssl.enable", String.valueOf(p.ssl() != null && p.ssl()));
        js.put("mail.smtp.connectiontimeout", "5000");
        js.put("mail.smtp.timeout", "10000");
        js.put("mail.smtp.writetimeout", "10000");
        return s;
    }
}
