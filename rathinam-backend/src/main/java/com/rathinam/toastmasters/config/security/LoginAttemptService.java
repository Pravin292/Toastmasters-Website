package com.rathinam.toastmasters.config.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Locks an account for a while after repeated failed logins, so a password can not be guessed by trying
 * from many addresses. In memory: it resets on restart and is per server instance.
 */
@Service
public class LoginAttemptService {

    private record Attempts(int failures, Instant lockedUntil) {}

    private final ConcurrentHashMap<String, Attempts> attempts = new ConcurrentHashMap<>();
    private final int maxFailures;
    private final Duration lockDuration;

    public LoginAttemptService(@Value("${app.security.login-max-failures:5}") int maxFailures,
                               @Value("${app.security.login-lock-minutes:15}") long lockMinutes) {
        this.maxFailures = maxFailures;
        this.lockDuration = Duration.ofMinutes(lockMinutes);
    }

    public boolean isLocked(String email) {
        Attempts a = attempts.get(key(email));
        if (a == null || a.lockedUntil() == null) {
            return false;
        }
        if (Instant.now().isAfter(a.lockedUntil())) {
            attempts.remove(key(email));
            return false;
        }
        return true;
    }

    public void recordFailure(String email) {
        attempts.compute(key(email), (k, old) -> {
            int failures = (old == null ? 0 : old.failures()) + 1;
            return new Attempts(failures, failures >= maxFailures ? Instant.now().plus(lockDuration) : null);
        });
        if (attempts.size() > 10_000) {
            Instant now = Instant.now();
            attempts.entrySet().removeIf(e -> e.getValue().lockedUntil() != null && now.isAfter(e.getValue().lockedUntil()));
        }
    }

    public void recordSuccess(String email) {
        attempts.remove(key(email));
    }

    public long lockMinutes() {
        return lockDuration.toMinutes();
    }

    private static String key(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }
}
