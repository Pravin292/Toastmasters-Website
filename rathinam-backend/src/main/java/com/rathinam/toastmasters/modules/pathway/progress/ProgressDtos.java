package com.rathinam.toastmasters.modules.pathway.progress;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class ProgressDtos {
    private ProgressDtos() {}

    /** COMPLETED is only ever shown for a verified record. */
    public enum LevelState { COMPLETED, IN_PROGRESS, NOT_STARTED, NOT_VERIFIED, NEEDS_REVIEW }

    public record LevelView(int level, LevelState state, LocalDate completedOn, String source, String sourceRef,
                            OffsetDateTime verifiedAt, UUID recordId) {}

    public record MemberProgress(UUID memberId, String memberName, String pathwayCode, String pathwayName,
                                 List<LevelView> levels, int completedLevels, int highestCompletedLevel,
                                 boolean pathwayComplete, String status, OffsetDateTime lastVerified) {}

    public record Summary(int membersTracked, int membersWithPathway, int totalCompletedLevels,
                          int membersWithCompletedPathway, int possibleLevels, int clubProgressPercent, int pendingReview) {}

    public record Dashboard(Summary summary, List<MemberProgress> members) {}

    public record RecordRequest(@NotNull UUID memberId, @NotBlank @Size(max = 50) String pathwayCode,
                                @Min(1) @Max(5) int level, LocalDate completedOn,
                                @Size(max = 300) String sourceRef, @Size(max = 500) String note) {}

    public record ReviewItem(UUID recordId, UUID memberId, String memberName, String pathwayName, int level,
                             LocalDate completedOn, String source, String sourceRef, String note, String status) {}

    public record UnmatchedRow(int line, String name, String email, String reason) {}

    public record ImportResult(UUID batchId, int rowsRead, int created, int unchanged, int forReview,
                               List<UnmatchedRow> unmatched) {}

    public record BatchView(UUID id, String sourceName, String fileName, int rowsRead, int created, int unchanged,
                            int forReview, int unmatched, String importedBy, java.time.LocalDateTime at) {}
}
