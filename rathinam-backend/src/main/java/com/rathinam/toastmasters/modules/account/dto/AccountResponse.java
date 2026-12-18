package com.rathinam.toastmasters.modules.account.dto;

import com.rathinam.toastmasters.modules.account.entity.AccountRole;

import java.time.LocalDateTime;
import java.util.UUID;

/** An account as an administrator sees it. The password hash is never part of any response. */
public record AccountResponse(UUID id, String email, AccountRole role, boolean enabled,
                              UUID memberId, String displayName, LocalDateTime createdAt) {}
