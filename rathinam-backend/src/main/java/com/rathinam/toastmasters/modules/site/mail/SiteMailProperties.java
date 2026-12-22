package com.rathinam.toastmasters.modules.site.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Email for the public website's forms (app.mail.* in application.yml). Every value comes from the environment;
 * nothing is committed. Email stays off until both a mail server (MAIL_HOST) and a recipient (APP_NOTIFY_EMAIL) are
 * set; until then submissions are still saved and stay "pending", and are sent once email is configured.
 */
@ConfigurationProperties(prefix = "app.mail")
public record SiteMailProperties(
        String host,
        Integer port,
        String username,
        String password,
        Boolean starttls,
        Boolean ssl,
        String from,
        String fromName,
        String notifyTo,
        String timeZone,
        Integer maxPerMinute) {

    public boolean configured() {
        return notBlank(host) && notBlank(notifyTo) && notBlank(sender());
    }

    /** The From address: MAIL_FROM, or the account the server signs in with. */
    public String sender() {
        return notBlank(from) ? from.strip() : (username == null ? null : username.strip());
    }

    public String displayName() { return notBlank(fromName) ? fromName.strip() : "Rathinam Toastmasters Website"; }
    public String zone() { return notBlank(timeZone) ? timeZone.strip() : "Asia/Kolkata"; }
    public int perMinute() { return maxPerMinute == null || maxPerMinute < 1 ? 20 : maxPerMinute; }

    private static boolean notBlank(String s) { return s != null && !s.isBlank(); }
}
