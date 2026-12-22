package com.rathinam.toastmasters.modules.site.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.time.LocalDateTime;

/** The delivery record of one submission's email to the club (columns email_* on its table, see V18). */
@Embeddable
public class EmailDelivery {
    @Enumerated(EnumType.STRING) @Column(name = "email_status", nullable = false, length = 20)
    private EmailDeliveryStatus status = EmailDeliveryStatus.PENDING;
    @Column(name = "email_attempts", nullable = false) private int attempts;
    @Column(name = "email_last_error", length = 500) private String lastError;
    @Column(name = "email_sent_at") private LocalDateTime sentAt;
    @Column(name = "email_next_attempt_at") private LocalDateTime nextAttemptAt;

    public EmailDeliveryStatus getStatus() { return status; }
    public void setStatus(EmailDeliveryStatus v) { this.status = v; }
    public int getAttempts() { return attempts; }
    public void setAttempts(int v) { this.attempts = v; }
    public String getLastError() { return lastError; }
    public void setLastError(String v) { this.lastError = v; }
    public LocalDateTime getSentAt() { return sentAt; }
    public void setSentAt(LocalDateTime v) { this.sentAt = v; }
    public LocalDateTime getNextAttemptAt() { return nextAttemptAt; }
    public void setNextAttemptAt(LocalDateTime v) { this.nextAttemptAt = v; }
}
