package com.rathinam.toastmasters.modules.pathway.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record EnrollmentResponse(UUID memberId, String pathwayCode, String pathwayName, int currentLevel,
                                 String levelName, boolean completed, OffsetDateTime startedAt) {}
