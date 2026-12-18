package com.rathinam.toastmasters.config.bootstrap;

import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import com.rathinam.toastmasters.modules.account.repository.AccountRepository;
import com.rathinam.toastmasters.modules.member.entity.MemberEntity;
import com.rathinam.toastmasters.modules.member.entity.MemberStatus;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Creates the first administrator, so a fresh database is usable. It only acts while no ADMIN account exists,
 * and only when both APP_BOOTSTRAP_ADMIN_EMAIL and APP_BOOTSTRAP_ADMIN_PASSWORD are set. The password is never logged.
 * After the first sign-in, change it from the account menu and remove the two variables.
 */
@Component
@Profile("!test") // the controller tests mock the datasource
@Order(1)
public class BootstrapAdminRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAdminRunner.class);

    private final AccountRepository accounts;
    private final MemberRepository members;
    private final PasswordEncoder encoder;
    private final String email;
    private final String password;

    public BootstrapAdminRunner(AccountRepository accounts, MemberRepository members, PasswordEncoder encoder,
                                @Value("${app.bootstrap-admin.email:}") String email,
                                @Value("${app.bootstrap-admin.password:}") String password) {
        this.accounts = accounts;
        this.members = members;
        this.encoder = encoder;
        this.email = email == null ? "" : email.trim().toLowerCase();
        this.password = password == null ? "" : password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (accounts.existsByRole(AccountRole.ADMIN)) {
            return;
        }
        if (email.isEmpty() || password.isEmpty()) {
            log.warn("No administrator exists. Set APP_BOOTSTRAP_ADMIN_EMAIL and APP_BOOTSTRAP_ADMIN_PASSWORD to create one.");
            return;
        }
        if (password.length() < 10) {
            throw new IllegalStateException("APP_BOOTSTRAP_ADMIN_PASSWORD must be at least 10 characters");
        }
        AccountEntity account = new AccountEntity();
        account.setEmail(email);
        account.setPasswordHash(encoder.encode(password));
        account.setRole(AccountRole.ADMIN);
        account.setEnabled(true);
        AccountEntity saved = accounts.save(account);

        MemberEntity member = members.findByEmailIgnoreCase(email).orElseGet(MemberEntity::new);
        member.setAccountId(saved.getId());
        if (member.getEmail() == null) {
            member.setFirstName("Club");
            member.setLastName("Administrator");
            member.setDisplayName("Club Administrator");
            member.setEmail(email);
            member.setJoinDate(LocalDate.now());
            member.setStatus(MemberStatus.ACTIVE);
        }
        members.save(member);
        log.info("Created the first administrator account {}", email);
    }
}
