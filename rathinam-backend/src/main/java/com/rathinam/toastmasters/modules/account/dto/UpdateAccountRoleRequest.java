package com.rathinam.toastmasters.modules.account.dto;

import com.rathinam.toastmasters.modules.account.entity.AccountRole;
import jakarta.validation.constraints.NotNull;

public record UpdateAccountRoleRequest(@NotNull(message = "Role is required") AccountRole role) {}
