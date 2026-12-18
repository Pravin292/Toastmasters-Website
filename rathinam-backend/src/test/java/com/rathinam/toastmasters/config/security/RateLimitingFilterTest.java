package com.rathinam.toastmasters.config.security;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class RateLimitingFilterTest {

    private MockHttpServletResponse call(RateLimitingFilter filter, String path, String remote, String forwardedFor) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", path);
        request.setRequestURI(path);
        request.setRemoteAddr(remote);
        if (forwardedFor != null) {
            request.addHeader("X-Forwarded-For", forwardedFor);
        }
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, mock(FilterChain.class));
        return response;
    }

    @Test
    void blocksAnAddressAfterTheLimit() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(3);
        for (int i = 0; i < 3; i++) {
            assertEquals(200, call(filter, "/api/v1/auth/login", "10.0.0.1", null).getStatus());
        }
        MockHttpServletResponse blocked = call(filter, "/api/v1/auth/login", "10.0.0.1", null);
        assertEquals(429, blocked.getStatus());
        assertEquals("60", blocked.getHeader("Retry-After"));
    }

    @Test
    void aForgedForwardedForHeaderDoesNotBypassTheLimit() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(2);
        call(filter, "/api/v1/auth/login", "10.0.0.2", "1.1.1.1");
        call(filter, "/api/v1/auth/login", "10.0.0.2", "2.2.2.2");
        assertEquals(429, call(filter, "/api/v1/auth/login", "10.0.0.2", "3.3.3.3").getStatus());
    }

    @Test
    void otherAddressesAreIndependent() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(1);
        call(filter, "/api/v1/auth/login", "10.0.0.3", null);
        assertEquals(200, call(filter, "/api/v1/auth/login", "10.0.0.4", null).getStatus());
    }

    @Test
    void onlyAuthenticationEndpointsAreLimited() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(1);
        for (int i = 0; i < 5; i++) {
            assertEquals(200, call(filter, "/api/v1/meetings", "10.0.0.5", null).getStatus());
        }
    }

    @Test
    void registrationAndPasswordChangeShareTheProtection() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(1);
        call(filter, "/api/v1/auth/register", "10.0.0.6", null);
        assertEquals(429, call(filter, "/api/v1/auth/change-password", "10.0.0.6", null).getStatus());
    }
}
