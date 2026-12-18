package com.rathinam.toastmasters.modules.auth;

import com.rathinam.toastmasters.config.security.CustomUserDetails;
import com.rathinam.toastmasters.config.security.JwtProvider;
import com.rathinam.toastmasters.config.security.LoginAttemptService;
import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import com.rathinam.toastmasters.modules.account.repository.AccountRepository;
import com.rathinam.toastmasters.modules.auth.dto.ChangePasswordRequest;
import com.rathinam.toastmasters.modules.auth.dto.LoginRequest;
import com.rathinam.toastmasters.modules.auth.dto.RegisterRequest;
import com.rathinam.toastmasters.modules.auth.exception.AccountTemporarilyLockedException;
import com.rathinam.toastmasters.modules.auth.exception.InvalidPasswordChangeException;
import com.rathinam.toastmasters.modules.auth.exception.RegistrationClosedException;
import com.rathinam.toastmasters.modules.auth.service.AuthService;
import com.rathinam.toastmasters.modules.member.entity.MemberEntity;
import com.rathinam.toastmasters.modules.member.exception.DuplicateEmailException;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AuthServiceSecurityTest {

    @Mock AuthenticationManager authenticationManager;
    @Mock JwtProvider jwtProvider;
    @Mock AccountRepository accounts;
    @Mock MemberRepository members;

    PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    LoginAttemptService attempts = new LoginAttemptService(3, 15);
    AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(authenticationManager, jwtProvider, accounts, members, encoder, attempts, "club-code", true);
        when(accounts.save(any(AccountEntity.class))).thenAnswer(i -> {
            AccountEntity a = i.getArgument(0);
            if (a.getId() == null) a.setId(UUID.randomUUID());
            return a;
        });
        when(members.save(any(MemberEntity.class))).thenAnswer(i -> i.getArgument(0));
        when(jwtProvider.generateToken(any())).thenReturn("jwt");
        AccountEntity account = new AccountEntity();
        account.setEmail("new@club.org");
        account.setRole(AccountRole.MEMBER);
        CustomUserDetails principal = new CustomUserDetails(account);
        when(authenticationManager.authenticate(any())).thenReturn(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
    }

    private RegisterRequest request(String invite) {
        RegisterRequest r = new RegisterRequest("Asha", "Rao", "New@Club.org", "Passw0rdOK");
        r.setInviteCode(invite);
        return r;
    }

    @Test
    void registrationNeedsTheInviteCode() {
        assertThrows(RegistrationClosedException.class, () -> service.registerUser(request(null)));
        assertThrows(RegistrationClosedException.class, () -> service.registerUser(request("wrong")));
        verify(accounts, never()).save(any());
    }

    @Test
    void registrationIsClosedWhenSwitchedOff() {
        AuthService closed = new AuthService(authenticationManager, jwtProvider, accounts, members, encoder, attempts, "", false);
        assertThrows(RegistrationClosedException.class, () -> closed.registerUser(request("")));
        assertThrows(RegistrationClosedException.class, () -> closed.registerUser(request("anything")));
        org.junit.jupiter.api.Assertions.assertFalse(closed.isRegistrationOpen());
    }

    @Test
    void registrationIsOpenWithoutACodeWhenNoneIsConfigured() {
        AuthService open = new AuthService(authenticationManager, jwtProvider, accounts, members, encoder, attempts, "", true);
        org.junit.jupiter.api.Assertions.assertTrue(open.isRegistrationOpen());
        org.junit.jupiter.api.Assertions.assertFalse(open.isInviteCodeRequired());
        open.registerUser(request(null));
        ArgumentCaptor<AccountEntity> captor = ArgumentCaptor.forClass(AccountEntity.class);
        verify(accounts).save(captor.capture());
        assertEquals(AccountRole.MEMBER, captor.getValue().getRole());
    }

    @Test
    void newPeopleAreAlwaysPlainMembersWithAHashedPassword() {
        service.registerUser(request("club-code"));
        ArgumentCaptor<AccountEntity> captor = ArgumentCaptor.forClass(AccountEntity.class);
        verify(accounts).save(captor.capture());
        AccountEntity saved = captor.getValue();
        assertEquals(AccountRole.MEMBER, saved.getRole());
        assertEquals("new@club.org", saved.getEmail());
        assertNotEquals("Passw0rdOK", saved.getPasswordHash());
        assertTrue(encoder.matches("Passw0rdOK", saved.getPasswordHash()));
    }

    @Test
    void registeringClaimsAProfileAnOfficerAlreadyCreated() {
        MemberEntity existing = new MemberEntity();
        existing.setEmail("new@club.org");
        when(members.findByEmailIgnoreCase("new@club.org")).thenReturn(Optional.of(existing));
        service.registerUser(request("club-code"));
        assertTrue(existing.getAccountId() != null, "the existing profile is linked to the new account");
        verify(members).save(existing);
    }

    @Test
    void aProfileThatAlreadyHasAnAccountCannotBeClaimedAgain() {
        MemberEntity taken = new MemberEntity();
        taken.setEmail("new@club.org");
        taken.setAccountId(UUID.randomUUID());
        when(members.findByEmailIgnoreCase("new@club.org")).thenReturn(Optional.of(taken));
        assertThrows(DuplicateEmailException.class, () -> service.registerUser(request("club-code")));
    }

    @Test
    void repeatedFailedLoginsLockTheAccount() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("bad"));
        LoginRequest login = new LoginRequest();
        login.setEmail("Victim@Club.org");
        login.setPassword("wrong-password");
        for (int i = 0; i < 3; i++) {
            assertThrows(BadCredentialsException.class, () -> service.authenticateUser(login));
        }
        assertThrows(AccountTemporarilyLockedException.class, () -> service.authenticateUser(login));
    }

    @Test
    void changingPasswordNeedsTheCurrentOneAndAnActualChange() {
        AccountEntity account = new AccountEntity();
        account.setEmail("a@club.org");
        account.setPasswordHash(encoder.encode("OldPassw0rd"));
        when(accounts.findByEmail("a@club.org")).thenReturn(Optional.of(account));

        ChangePasswordRequest wrong = new ChangePasswordRequest();
        wrong.setCurrentPassword("not-it-1");
        wrong.setNewPassword("BrandNew1pass");
        assertThrows(InvalidPasswordChangeException.class, () -> service.changePassword("a@club.org", wrong));

        ChangePasswordRequest same = new ChangePasswordRequest();
        same.setCurrentPassword("OldPassw0rd");
        same.setNewPassword("OldPassw0rd");
        assertThrows(InvalidPasswordChangeException.class, () -> service.changePassword("a@club.org", same));

        ChangePasswordRequest ok = new ChangePasswordRequest();
        ok.setCurrentPassword("OldPassw0rd");
        ok.setNewPassword("BrandNew1pass");
        service.changePassword("a@club.org", ok);
        assertTrue(encoder.matches("BrandNew1pass", account.getPasswordHash()));
    }
}
