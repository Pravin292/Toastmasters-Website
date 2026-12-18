package com.rathinam.toastmasters.config.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/**
 * Per-address limit on the sign-in and registration endpoints.
 *
 * The address is the socket peer ({@code getRemoteAddr}). A client-supplied X-Forwarded-For header is
 * never read here, because anyone can forge it. Behind a trusted proxy, set FORWARD_HEADERS_STRATEGY so the
 * container resolves the real client address itself before this filter runs.
 */
@Component
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;

    private final int maxRequests;
    private final ConcurrentHashMap<String, Deque<Long>> requests = new ConcurrentHashMap<>();

    public RateLimitingFilter(@Value("${app.security.ip-requests-per-minute:20}") int maxRequests) {
        this.maxRequests = maxRequests;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (isLimitedPath(request.getRequestURI()) && !allow(request.getRemoteAddr())) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "60");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"success\":false,\"data\":null,\"message\":\"Too many attempts from this address. Please wait a minute and try again.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    private boolean allow(String client) {
        long now = System.currentTimeMillis();
        long windowStart = now - WINDOW_MS;
        Deque<Long> stamps = requests.computeIfAbsent(client, k -> new ConcurrentLinkedDeque<>());
        boolean allowed;
        synchronized (stamps) {
            while (!stamps.isEmpty() && stamps.peekFirst() < windowStart) {
                stamps.pollFirst();
            }
            allowed = stamps.size() < maxRequests;
            if (allowed) {
                stamps.addLast(now);
            }
        }
        if (requests.size() > 5_000) {
            requests.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    return e.getValue().isEmpty() || e.getValue().peekLast() < windowStart;
                }
            });
        }
        return allowed;
    }

    private static boolean isLimitedPath(String path) {
        return path != null && (path.endsWith("/api/v1/auth/login")
                || path.endsWith("/api/v1/auth/register")
                || path.endsWith("/api/v1/auth/change-password"));
    }
}
