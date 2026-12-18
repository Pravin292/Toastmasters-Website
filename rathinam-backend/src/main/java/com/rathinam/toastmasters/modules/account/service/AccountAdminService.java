package com.rathinam.toastmasters.modules.account.service;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.rathinam.toastmasters.modules.account.dto.AccountResponse;
import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import com.rathinam.toastmasters.modules.account.repository.AccountRepository;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** Administration of sign-in accounts: who is an officer, who is switched off, and password resets. */
@Service
public class AccountAdminService {

    private static final Logger log = LoggerFactory.getLogger(AccountAdminService.class);

    private final AccountRepository accounts;
    private final MemberRepository members;
    private final PasswordEncoder encoder;

    public AccountAdminService(AccountRepository accounts, MemberRepository members, PasswordEncoder encoder) {
        this.accounts = accounts;
        this.members = members;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> listAccounts() {
        return accounts.findAll().stream().map(this::toResponse)
                .sorted((a, b) -> a.email().compareToIgnoreCase(b.email()))
                .toList();
    }

    @Transactional
    public AccountResponse changeRole(UUID id, AccountRole role, String actorEmail) {
        AccountEntity account = find(id);
        refuseSelfChange(account, actorEmail, "change your own role");
        if (account.getRole() == AccountRole.ADMIN && role != AccountRole.ADMIN) {
            requireAnotherAdmin(account);
        }
        account.setRole(role);
        log.info("Account {} role set to {} by {}", id, role, actorEmail);
        return toResponse(accounts.save(account));
    }

    @Transactional
    public AccountResponse setEnabled(UUID id, boolean enabled, String actorEmail) {
        AccountEntity account = find(id);
        if (!enabled) {
            refuseSelfChange(account, actorEmail, "disable your own account");
            if (account.getRole() == AccountRole.ADMIN) {
                requireAnotherAdmin(account);
            }
        }
        account.setEnabled(enabled);
        log.info("Account {} {} by {}", id, enabled ? "enabled" : "disabled", actorEmail);
        return toResponse(accounts.save(account));
    }

    @Transactional
    public void resetPassword(UUID id, String newPassword, String actorEmail) {
        AccountEntity account = find(id);
        account.setPasswordHash(encoder.encode(newPassword));
        accounts.save(account);
        log.info("Password for account {} reset by {}", id, actorEmail);
    }

    private AccountEntity find(UUID id) {
        return accounts.findById(id).orElseThrow(() ->
                new com.rathinam.toastmasters.modules.member.exception.MemberNotFoundException(id));
    }

    private static void refuseSelfChange(AccountEntity account, String actorEmail, String what) {
        if (account.getEmail().equalsIgnoreCase(actorEmail)) {
            throw new BusinessRuleException("You can not " + what + ". Ask another administrator.");
        }
    }

    /** The club must always keep at least one enabled administrator. */
    private void requireAnotherAdmin(AccountEntity leaving) {
        if (leaving.isEnabled() && accounts.countEnabledByRole(AccountRole.ADMIN) <= 1) {
            throw new BusinessRuleException("The club must keep at least one enabled administrator");
        }
    }

    private AccountResponse toResponse(AccountEntity a) {
        var member = members.findByAccountId(a.getId());
        return new AccountResponse(a.getId(), a.getEmail(), a.getRole(), a.isEnabled(),
                member.map(m -> m.getId()).orElse(null),
                member.map(m -> m.getDisplayName()).orElse(null), a.getCreatedAt());
    }
}
