package com.rathinam.toastmasters.modules.site.dto;

import com.rathinam.toastmasters.modules.site.entity.CouncilPosition;
import com.rathinam.toastmasters.modules.site.entity.EnquiryStatus;
import com.rathinam.toastmasters.modules.site.entity.EnquirySubject;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Everything the public website and its admin screens exchange with the API. */
public final class SiteDtos {

    private SiteDtos() {}

    // ================================ public (read) ================================

    public record PublicPhoto(UUID id, String url, String caption) {}

    public record PublicMeeting(String slug, Integer number, String title, String theme, String type, boolean upcoming,
                                OffsetDateTime startsAt, OffsetDateTime endsAt, String venue, String description,
                                String coverUrl, String albumSlug) {}

    public record PublicMeetingDetail(PublicMeeting meeting, String highlights, String announcements, String specialGuests,
                                      List<PublicPhoto> photos) {}

    public record PublicAlbum(String slug, String title, LocalDate date, String category, String description,
                              String coverUrl, long photoCount, String meetingSlug) {}

    public record PublicAlbumDetail(PublicAlbum album, List<PublicPhoto> photos) {}

    public record PublicLatestPhoto(UUID id, String url, String caption, String albumSlug, String albumTitle) {}

    public record PublicPage<T>(List<T> items, int page, int size, long total, boolean last) {}

    public record PublicTerm(String label, LocalDate startsOn, LocalDate endsOn) {}

    public record PublicCouncilMember(UUID id, String position, String positionTitle, String fullName, String bio,
                                      String message, String linkedinUrl, String photoUrl) {}

    public record PublicCouncil(PublicTerm term, List<PublicCouncilMember> members, String presidentMessage) {}

    public record PublicPastCouncil(PublicTerm term, List<PublicCouncilMember> members) {}

    /** Only present when the club has switched statistics on (stats.enabled), so demo data is never shown. */
    public record PublicStats(long activeMembers, long meetingsHeld, long albums) {}

    // ================================ public (forms) ================================

    public record GuestRegistrationRequest(
            @NotBlank @Size(max = 150) String fullName,
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Pattern(regexp = "^[+0-9 ()-]{7,20}$", message = "Enter a valid phone number") String phone,
            @NotBlank @Size(max = 150) String department,
            @NotBlank @Size(max = 30) String yearOfStudy,
            @FutureOrPresent LocalDate preferredDate,
            @Size(max = 1500) String interest,
            @AssertTrue(message = "Please agree to the privacy notice") boolean consent,
            /* Left empty by people; filled by bots. */ @Size(max = 200) String website) {}

    public record ContactRequest(
            @NotBlank @Size(max = 150) String fullName,
            @NotBlank @Email @Size(max = 255) String email,
            @NotNull EnquirySubject subject,
            @NotBlank @Size(min = 10, max = 3000) String message,
            @Size(max = 200) String website) {}

    // ================================ admin ================================

    public record Overview(long publishedMeetings, long upcomingMeetings, long albums, long publishedAlbums, long photos,
                           String currentTerm, long councilPublished, long guestPending, long guestTotal,
                           long contactPending, long contactTotal, long settingsAwaitingVerification) {}

    public record SettingView(String key, String label, String group, String kind, String help, String value,
                              boolean verified, LocalDateTime updatedAt, String updatedBy) {}

    public record SettingUpdate(@Size(max = 6000) String value, boolean verified) {}

    public record TermRequest(@NotBlank @Size(max = 60) String label, LocalDate startsOn, LocalDate endsOn, boolean current,
                              @Size(max = 4000) String presidentMessage, boolean presidentMessagePublished) {}

    public record TermView(UUID id, String label, LocalDate startsOn, LocalDate endsOn, boolean current,
                           String presidentMessage, boolean presidentMessagePublished, List<CouncilMemberView> members) {}

    public record CouncilMemberRequest(@NotNull UUID termId, @NotNull CouncilPosition position,
                                       @NotBlank @Size(max = 150) String fullName, @Size(max = 2000) String bio,
                                       @Size(max = 1500) String message,
                                       @Size(max = 300) @Pattern(regexp = "^$|^https://([a-z]{2,3}\\.)?linkedin\\.com/.+$",
                                               message = "Use a full LinkedIn address starting with https://") String linkedinUrl,
                                       boolean published, int sortOrder) {}

    public record CouncilMemberView(UUID id, UUID termId, CouncilPosition position, String positionTitle, String fullName,
                                    String bio, String message, String linkedinUrl, String photoUrl, boolean published,
                                    int sortOrder) {}

    public record MeetingPublicationView(UUID id, Integer number, OffsetDateTime startsAt, String theme, String type,
                                         String status, String venue, boolean published, String slug, String highlights,
                                         String announcements, String specialGuests, UUID albumId, String albumTitle) {}

    public record MeetingPublicationRequest(boolean published, @Size(max = 6000) String highlights,
                                            @Size(max = 6000) String announcements, @Size(max = 500) String specialGuests) {}

    public record AlbumPublicationView(UUID id, String title, LocalDate date, String category, boolean published, String slug,
                                       UUID meetingId, Integer meetingNumber, long photoCount, String coverUrl) {}

    public record AlbumPublicationRequest(boolean published,
                                          @NotBlank @Pattern(regexp = "MEETING|SPECIAL_EVENT|LEADERSHIP|CLUB_ACTIVITY") String category,
                                          UUID meetingId) {}

    public record ImageOrderRequest(@NotNull @Size(max = 500) List<UUID> imageIds) {}

    public record GuestRegistrationView(UUID id, String fullName, String email, String phone, String department,
                                        String yearOfStudy, LocalDate preferredDate, String interest, EnquiryStatus status,
                                        String internalNotes, LocalDateTime createdAt, EmailDeliveryView delivery) {}

    public record ContactEnquiryView(UUID id, String fullName, String email, EnquirySubject subject, String message,
                                     EnquiryStatus status, String internalNotes, LocalDateTime createdAt, EmailDeliveryView delivery) {}

    /** Whether the club's notification email for a submission went out (officers only). */
    public record EmailDeliveryView(com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus status, int attempts,
                                    String lastError, LocalDateTime sentAt, LocalDateTime nextAttemptAt) {}

    /** Whether website email is switched on, and where notifications go (officers only; never any credential). */
    public record EmailSettingsView(boolean configured, String recipient) {}

    public record EnquiryUpdate(@NotNull EnquiryStatus status, @Size(max = 4000) String internalNotes) {}

    public record Settings(Map<String, String> values) {}
}
