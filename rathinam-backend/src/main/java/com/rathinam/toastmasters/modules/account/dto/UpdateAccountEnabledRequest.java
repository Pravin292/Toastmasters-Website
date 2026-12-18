package com.rathinam.toastmasters.modules.account.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateAccountEnabledRequest(@NotNull(message = "enabled is required") Boolean enabled) {}
