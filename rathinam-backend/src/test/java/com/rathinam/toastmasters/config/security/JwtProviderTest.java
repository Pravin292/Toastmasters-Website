package com.rathinam.toastmasters.config.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtProviderTest {

    private static final String SECRET = "a-test-secret-that-is-comfortably-longer-than-32-bytes";

    @Test
    void refusesToStartWithoutAStrongSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtProvider("", 1000));
        assertThrows(IllegalStateException.class, () -> new JwtProvider("too-short", 1000));
        assertThrows(IllegalStateException.class, () -> new JwtProvider(null, 1000));
    }

    @Test
    void issuesATokenThatValidatesAndCarriesTheEmail() {
        JwtProvider provider = new JwtProvider(SECRET, 60_000);
        var account = new com.rathinam.toastmasters.modules.account.entity.AccountEntity();
        account.setEmail("Member@Club.org");
        account.setRole(com.rathinam.toastmasters.modules.account.entity.AccountRole.MEMBER);
        var principal = new CustomUserDetails(account);
        String token = provider.generateToken(new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
        assertTrue(provider.validateToken(token));
        assertEquals("member@club.org", provider.getEmailFromToken(token));
    }

    @Test
    void rejectsTamperedExpiredForeignAndGarbageTokens() {
        JwtProvider provider = new JwtProvider(SECRET, 60_000);
        var key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));

        String valid = Jwts.builder().issuer(JwtProvider.ISSUER).subject("a@club.org")
                .expiration(new Date(System.currentTimeMillis() + 60_000)).signWith(key).compact();
        assertTrue(provider.validateToken(valid));
        assertFalse(provider.validateToken(valid.substring(0, valid.length() - 2) + "xx"), "tampered signature");

        String expired = Jwts.builder().issuer(JwtProvider.ISSUER).subject("a@club.org")
                .expiration(new Date(System.currentTimeMillis() - 1000)).signWith(key).compact();
        assertFalse(provider.validateToken(expired), "expired");

        String otherKey = Jwts.builder().issuer(JwtProvider.ISSUER).subject("a@club.org")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor("a-completely-different-secret-value-0123456789".getBytes(StandardCharsets.UTF_8))).compact();
        assertFalse(provider.validateToken(otherKey), "signed with a different key");

        String wrongIssuer = Jwts.builder().issuer("someone-else").subject("a@club.org")
                .expiration(new Date(System.currentTimeMillis() + 60_000)).signWith(key).compact();
        assertFalse(provider.validateToken(wrongIssuer), "wrong issuer");

        assertFalse(provider.validateToken("not-a-jwt"));
        assertFalse(provider.validateToken(""));
    }
}
