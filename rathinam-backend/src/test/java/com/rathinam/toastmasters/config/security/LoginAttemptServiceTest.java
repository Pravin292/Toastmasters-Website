package com.rathinam.toastmasters.config.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptServiceTest {

    @Test
    void locksAfterTheConfiguredNumberOfFailures() {
        LoginAttemptService service = new LoginAttemptService(3, 15);
        service.recordFailure("a@club.org");
        service.recordFailure("a@club.org");
        assertFalse(service.isLocked("a@club.org"));
        service.recordFailure("a@club.org");
        assertTrue(service.isLocked("a@club.org"));
    }

    @Test
    void emailMatchingIgnoresCaseAndWhitespace() {
        LoginAttemptService service = new LoginAttemptService(2, 15);
        service.recordFailure("A@Club.org");
        service.recordFailure("  a@club.ORG ");
        assertTrue(service.isLocked("a@club.org"));
    }

    @Test
    void aSuccessfulLoginClearsTheFailures() {
        LoginAttemptService service = new LoginAttemptService(3, 15);
        service.recordFailure("a@club.org");
        service.recordFailure("a@club.org");
        service.recordSuccess("a@club.org");
        service.recordFailure("a@club.org");
        assertFalse(service.isLocked("a@club.org"));
    }

    @Test
    void oneAccountLockingDoesNotAffectAnother() {
        LoginAttemptService service = new LoginAttemptService(1, 15);
        service.recordFailure("a@club.org");
        assertTrue(service.isLocked("a@club.org"));
        assertFalse(service.isLocked("b@club.org"));
    }

    @Test
    void theLockExpires() {
        LoginAttemptService service = new LoginAttemptService(1, 0); // zero-minute lock: already over
        service.recordFailure("a@club.org");
        assertFalse(service.isLocked("a@club.org"));
    }
}
