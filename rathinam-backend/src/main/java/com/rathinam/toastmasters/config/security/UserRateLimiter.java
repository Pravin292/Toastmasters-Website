package com.rathinam.toastmasters.config.security;

import org.springframework.stereotype.Component;

import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/** A small sliding-window limiter keyed by an arbitrary string (for example "ai:user@club.org"). */
@Component
public class UserRateLimiter {

    private static final long WINDOW_MS = 60_000L;
    private final ConcurrentHashMap<String, Deque<Long>> windows = new ConcurrentHashMap<>();

    /** Returns true and records the call if the key is under its limit for the last minute. */
    public boolean tryAcquire(String key, int limitPerMinute) {
        long now = System.currentTimeMillis();
        Deque<Long> stamps = windows.computeIfAbsent(key, k -> new ConcurrentLinkedDeque<>());
        synchronized (stamps) {
            while (!stamps.isEmpty() && stamps.peekFirst() < now - WINDOW_MS) {
                stamps.pollFirst();
            }
            if (stamps.size() >= limitPerMinute) {
                return false;
            }
            stamps.addLast(now);
            return true;
        }
    }
}
