package com.rathinam.toastmasters.modules.meetingrole.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record RoleSignUpRequest(@NotNull(message = "Role is required") UUID roleDefinitionId) {}
