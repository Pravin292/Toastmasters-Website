package com.rathinam.toastmasters.modules.pathway.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChoosePathwayRequest(@NotBlank(message = "Choose a pathway") @Size(max = 50) String pathwayCode) {}
