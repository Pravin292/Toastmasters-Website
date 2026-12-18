package com.rathinam.toastmasters.modules.account.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.account.dto.AccountResponse;
import com.rathinam.toastmasters.modules.account.dto.ResetPasswordRequest;
import com.rathinam.toastmasters.modules.account.dto.UpdateAccountEnabledRequest;
import com.rathinam.toastmasters.modules.account.dto.UpdateAccountRoleRequest;
import com.rathinam.toastmasters.modules.account.service.AccountAdminService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Account administration. Administrators only: this is where officer roles are granted. */
@RestController
@RequestMapping("/api/v1/accounts")
@PreAuthorize("hasRole('ADMIN')")
public class AccountController {

    private final AccountAdminService service;

    public AccountController(AccountAdminService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<AccountResponse>>> list() {
        return ResponseEntity.ok(ApiResponse.success(service.listAccounts(), "Accounts retrieved successfully"));
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<ApiResponse<AccountResponse>> changeRole(
            @PathVariable UUID id, @Valid @RequestBody UpdateAccountRoleRequest request, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                service.changeRole(id, request.role(), authentication.getName()), "Role updated"));
    }

    @PatchMapping("/{id}/enabled")
    public ResponseEntity<ApiResponse<AccountResponse>> setEnabled(
            @PathVariable UUID id, @Valid @RequestBody UpdateAccountEnabledRequest request, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                service.setEnabled(id, request.enabled(), authentication.getName()), "Account updated"));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @PathVariable UUID id, @Valid @RequestBody ResetPasswordRequest request, Authentication authentication) {
        service.resetPassword(id, request.newPassword(), authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Password reset"));
    }
}
