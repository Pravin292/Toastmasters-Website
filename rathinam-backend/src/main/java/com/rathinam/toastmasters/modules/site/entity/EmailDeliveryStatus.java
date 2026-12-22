package com.rathinam.toastmasters.modules.site.entity;

/** Where a form submission's email to the club stands. */
public enum EmailDeliveryStatus {
    /** Not sent yet: waiting for its first attempt or a retry (or for email to be configured). */
    PENDING,
    /** Accepted by the mail server. */
    SENT,
    /** Every automatic attempt failed; an officer can resend it from the dashboard. */
    FAILED,
    /** Submitted before email notifications existed; never sent. */
    SKIPPED
}
