package com.rathinam.toastmasters.modules.gallery.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public final class GalleryDtos {
    private GalleryDtos() {}

    public record ImageResponse(UUID id, UUID meetingId, String meetingTitle, String eventName, String caption,
                                String description, LocalDate takenOn, String url, long sizeBytes, LocalDateTime uploadedAt) {}

    public record ImagePage(List<ImageResponse> items, int page, int size, long total, boolean last) {}

    public record UpdateImageRequest(@Size(max = 200) String eventName, @Size(max = 300) String caption,
                                     @Size(max = 4000) String description, LocalDate takenOn, UUID meetingId) {}

    public record MeetingRequest(@NotBlank @Size(max = 200) String title, @NotNull LocalDate meetingDate,
                                 @Positive Integer meetingNumber, @Size(max = 255) String theme,
                                 @Size(max = 4000) String description) {}

    public record MeetingSummary(UUID id, String title, LocalDate meetingDate, Integer meetingNumber, String theme,
                                 String description, String coverUrl, long photoCount) {}

    public record MeetingDetail(MeetingSummary meeting, List<ImageResponse> images) {}

    public record MeetingPage(List<MeetingSummary> items, int page, int size, long total, boolean last) {}

    public record GalleryFilters(List<String> events, List<MeetingSummary> meetings) {}
}
