package com.rathinam.toastmasters.modules.account;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import com.rathinam.toastmasters.modules.account.repository.AccountRepository;
import com.rathinam.toastmasters.modules.account.service.AccountAdminService;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AccountAdminServiceTest {

    @Mock AccountRepository accounts;
    @Mock MemberRepository members;
    AccountAdminService service;
    AccountEntity admin;
    AccountEntity member;

    private AccountEntity account(String email, AccountRole role) {
        AccountEntity a = new AccountEntity();
        a.setId(UUID.randomUUID());
        a.setEmail(email);
        a.setRole(role);
        a.setEnabled(true);
        when(accounts.findById(a.getId())).thenReturn(Optional.of(a));
        return a;
    }

    @BeforeEach
    void setUp() {
        service = new AccountAdminService(accounts, members, new BCryptPasswordEncoder(4));
        admin = account("admin@club.org", AccountRole.ADMIN);
        member = account("member@club.org", AccountRole.MEMBER);
        when(accounts.save(any(AccountEntity.class))).thenAnswer(i -> i.getArgument(0));
        when(members.findByAccountId(any())).thenReturn(Optional.empty());
        when(accounts.countEnabledByRole(AccountRole.ADMIN)).thenReturn(1L);
    }

    @Test
    void anAdministratorCanPromoteAMember() {
        assertEquals(AccountRole.OFFICER, service.changeRole(member.getId(), AccountRole.OFFICER, "admin@club.org").role());
    }

    @Test
    void nobodyCanChangeOrDisableTheirOwnAccount() {
        assertThrows(BusinessRuleException.class, () -> service.changeRole(admin.getId(), AccountRole.MEMBER, "ADMIN@club.org"));
        assertThrows(BusinessRuleException.class, () -> service.setEnabled(admin.getId(), false, "admin@club.org"));
    }

    @Test
    void theLastEnabledAdministratorCannotBeDemotedOrDisabled() {
        assertThrows(BusinessRuleException.class, () -> service.changeRole(admin.getId(), AccountRole.OFFICER, "other@club.org"));
        assertThrows(BusinessRuleException.class, () -> service.setEnabled(admin.getId(), false, "other@club.org"));
        assertEquals(AccountRole.ADMIN, admin.getRole());
        assertTrue(admin.isEnabled());
    }

    @Test
    void anAdministratorCanBeDemotedWhenAnotherRemains() {
        when(accounts.countEnabledByRole(AccountRole.ADMIN)).thenReturn(2L);
        assertEquals(AccountRole.OFFICER, service.changeRole(admin.getId(), AccountRole.OFFICER, "other@club.org").role());
    }

    @Test
    void anAccountCanBeDisabledAndReEnabled() {
        assertFalse(service.setEnabled(member.getId(), false, "admin@club.org").enabled());
        assertTrue(service.setEnabled(member.getId(), true, "admin@club.org").enabled());
    }

    @Test
    void resetPasswordStoresAHashNotThePassword() {
        service.resetPassword(member.getId(), "TempPass123", "admin@club.org");
        assertFalse(member.getPasswordHash().contains("TempPass123"));
        assertTrue(new BCryptPasswordEncoder(4).matches("TempPass123", member.getPasswordHash()));
    }
}
