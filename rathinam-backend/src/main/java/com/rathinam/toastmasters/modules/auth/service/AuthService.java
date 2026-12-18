package com.rathinam.toastmasters.modules.auth.service;

import com.rathinam.toastmasters.config.security.CustomUserDetails;
import com.rathinam.toastmasters.config.security.JwtProvider;
import com.rathinam.toastmasters.config.security.LoginAttemptService;
import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import com.rathinam.toastmasters.modules.account.repository.AccountRepository;
import com.rathinam.toastmasters.modules.auth.dto.AuthResponse;
import com.rathinam.toastmasters.modules.auth.dto.ChangePasswordRequest;
import com.rathinam.toastmasters.modules.auth.dto.LoginRequest;
import com.rathinam.toastmasters.modules.auth.dto.RegisterRequest;
import com.rathinam.toastmasters.modules.auth.exception.AccountTemporarilyLockedException;
import com.rathinam.toastmasters.modules.auth.exception.InvalidPasswordChangeException;
import com.rathinam.toastmasters.modules.auth.exception.RegistrationClosedException;
import com.rathinam.toastmasters.modules.member.entity.MemberEntity;
import com.rathinam.toastmasters.modules.member.entity.MemberStatus;
import com.rathinam.toastmasters.modules.member.exception.DuplicateEmailException;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final AuthenticationManager authenticationManager;
    private final JwtProvider jwtProvider;
    private final AccountRepository accountRepository;
    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttempts;
    private final String inviteCode;
    private final boolean registrationEnabled;

    public AuthService(AuthenticationManager authenticationManager,
                       JwtProvider jwtProvider,
                       AccountRepository accountRepository,
                       MemberRepository memberRepository,
                       PasswordEncoder passwordEncoder,
                       LoginAttemptService loginAttempts,
                       @Value("${app.registration.invite-code:}") String inviteCode,
                       @Value("${app.registration.enabled:true}") boolean registrationEnabled) {
        this.authenticationManager = authenticationManager;
        this.jwtProvider = jwtProvider;
        this.accountRepository = accountRepository;
        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
        this.loginAttempts = loginAttempts;
        this.inviteCode = inviteCode == null ? "" : inviteCode.trim();
        this.registrationEnabled = registrationEnabled;
    }

    public AuthResponse authenticateUser(LoginRequest loginRequest) {
        String email = loginRequest.getEmail().trim().toLowerCase();
        if (loginAttempts.isLocked(email)) {
            throw new AccountTemporarilyLockedException(loginAttempts.lockMinutes());
        }
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, loginRequest.getPassword()));
        } catch (RuntimeException ex) {
            loginAttempts.recordFailure(email);
            throw ex;
        }
        loginAttempts.recordSuccess(email);
        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        return withIdentity(new AuthResponse(jwtProvider.generateToken(authentication), userDetails.getUsername(),
                userDetails.getAccount().getRole()), userDetails.getAccount());
    }

    /** Who is signed in, as the app needs it: the member profile behind the account (id and name). */
    public AuthResponse describe(CustomUserDetails userDetails) {
        return withIdentity(new AuthResponse(null, userDetails.getUsername(), userDetails.getAccount().getRole()),
                userDetails.getAccount());
    }

    private AuthResponse withIdentity(AuthResponse response, AccountEntity account) {
        memberRepository.findByAccountId(account.getId()).ifPresent(m -> {
            response.setMemberId(m.getId());
            response.setFirstName(m.getFirstName());
            response.setLastName(m.getLastName());
            response.setDisplayName(m.getDisplayName());
            response.setAvatarUrl(com.rathinam.toastmasters.modules.member.service.MemberPhotoService.urlFor(m));
        });
        return response;
    }

    @Transactional
    public AuthResponse registerUser(RegisterRequest request) {
        requireValidInvite(request.getInviteCode());

        String email = request.getEmail().trim().toLowerCase();
        // An officer may already have created this person's profile. Registering claims it instead of failing,
        // but only while no account is linked to it yet.
        MemberEntity existing = memberRepository.findByEmailIgnoreCase(email).orElse(null);
        if (accountRepository.existsByEmail(email) || (existing != null && existing.getAccountId() != null)) {
            throw new DuplicateEmailException(email);
        }

        AccountEntity account = new AccountEntity();
        account.setEmail(email);
        account.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        account.setRole(AccountRole.MEMBER); // never taken from the request: new people are always plain members
        account.setEnabled(true);
        AccountEntity saved = accountRepository.save(account);

        if (existing != null) {
            existing.setAccountId(saved.getId());
            memberRepository.save(existing);
        } else {
            MemberEntity member = new MemberEntity();
            member.setAccountId(saved.getId());
            member.setFirstName(request.getFirstName().trim());
            member.setLastName(request.getLastName().trim());
            member.setDisplayName(member.getFirstName() + " " + member.getLastName());
            member.setEmail(email);
            member.setPhoneNumber(request.getPhoneNumber());
            member.setJoinDate(LocalDate.now());
            member.setStatus(MemberStatus.ACTIVE);
            memberRepository.save(member);
        }

        LoginRequest login = new LoginRequest();
        login.setEmail(email);
        login.setPassword(request.getPassword());
        return authenticateUser(login);
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        AccountEntity account = accountRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new BadCredentialsException("Unknown account"));
        if (!passwordEncoder.matches(request.getCurrentPassword(), account.getPasswordHash())) {
            loginAttempts.recordFailure(account.getEmail());
            throw new InvalidPasswordChangeException("Your current password is not correct");
        }
        if (passwordEncoder.matches(request.getNewPassword(), account.getPasswordHash())) {
            throw new InvalidPasswordChangeException("Choose a new password that is different from the current one");
        }
        account.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        accountRepository.save(account);
        log.info("Password changed for account {}", account.getId());
    }

    /** What the sign-up screen needs to know: is registration open, and does it ask for a code? */
    public boolean isRegistrationOpen() {
        return registrationEnabled;
    }

    public boolean isInviteCodeRequired() {
        return registrationEnabled && !inviteCode.isEmpty();
    }

    /**
     * Registration is open to anyone unless it is switched off (APP_REGISTRATION_ENABLED=false). If an invite code is
     * configured, it must match. Either way a registrant is only ever a plain member.
     */
    private void requireValidInvite(String supplied) {
        if (!registrationEnabled) {
            throw new RegistrationClosedException();
        }
        if (inviteCode.isEmpty()) {
            return;
        }
        if (supplied == null) {
            throw new RegistrationClosedException();
        }
        boolean same = MessageDigest.isEqual(
                inviteCode.getBytes(StandardCharsets.UTF_8), supplied.trim().getBytes(StandardCharsets.UTF_8));
        if (!same) {
            throw new RegistrationClosedException();
        }
    }
}
