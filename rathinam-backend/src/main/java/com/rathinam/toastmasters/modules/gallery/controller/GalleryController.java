package com.rathinam.toastmasters.modules.gallery.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.gallery.dto.GalleryDtos.*;
import com.rathinam.toastmasters.modules.gallery.service.GalleryService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class GalleryController {

    private static final String OFFICER = "hasAnyRole('ADMIN', 'PRESIDENT', 'OFFICER')";

    private final GalleryService service;

    public GalleryController(GalleryService service) {
        this.service = service;
    }

    // ----- photographs -----

    @GetMapping("/gallery/images")
    public ApiResponse<ImagePage> images(@RequestParam(required = false) UUID meetingId,
                                         @RequestParam(required = false) String event,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "24") int size) {
        return ApiResponse.success(service.search(meetingId, event, from, to, page, size), "Photographs retrieved");
    }

    @GetMapping("/gallery/filters")
    public ApiResponse<GalleryFilters> filters() {
        return ApiResponse.success(service.filters(), "Filters retrieved");
    }

    @PostMapping(value = "/gallery/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(OFFICER)
    public ResponseEntity<ApiResponse<List<ImageResponse>>> upload(
            @RequestPart("files") List<MultipartFile> files,
            @RequestParam(required = false) UUID meetingId,
            @RequestParam(required = false) String eventName,
            @RequestParam(required = false) String caption,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate takenOn) {
        return new ResponseEntity<>(ApiResponse.success(
                service.upload(files, meetingId, eventName, caption, description, takenOn), "Photographs uploaded"), HttpStatus.CREATED);
    }

    @PatchMapping("/gallery/images/{id}")
    @PreAuthorize(OFFICER)
    public ApiResponse<ImageResponse> update(@PathVariable UUID id, @Valid @RequestBody UpdateImageRequest req) {
        return ApiResponse.success(service.update(id, req), "Photograph updated");
    }

    @DeleteMapping("/gallery/images/{id}")
    @PreAuthorize(OFFICER)
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.success(null, "Photograph deleted");
    }

    /** The picture itself. Public, so an img tag can load it; the id is an unguessable UUID. */
    @GetMapping("/gallery/images/{id}/file")
    public ResponseEntity<Resource> file(@PathVariable UUID id) {
        return service.file(id)
                .map(e -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(e.getKey().getContentType()))
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                        .header("X-Content-Type-Options", "nosniff")
                        .body(e.getValue()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // ----- meeting archives -----

    @GetMapping("/archive/meetings")
    public ApiResponse<MeetingPage> meetings(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.success(service.listMeetings(page, size), "Meetings retrieved");
    }

    @GetMapping("/archive/meetings/{id}")
    public ApiResponse<MeetingDetail> meeting(@PathVariable UUID id) {
        return ApiResponse.success(service.meetingDetail(id), "Meeting retrieved");
    }

    @PostMapping("/archive/meetings")
    @PreAuthorize(OFFICER)
    public ResponseEntity<ApiResponse<MeetingSummary>> createMeeting(@Valid @RequestBody MeetingRequest req) {
        return new ResponseEntity<>(ApiResponse.success(service.createMeeting(req), "Meeting created"), HttpStatus.CREATED);
    }

    @PutMapping("/archive/meetings/{id}")
    @PreAuthorize(OFFICER)
    public ApiResponse<MeetingSummary> updateMeeting(@PathVariable UUID id, @Valid @RequestBody MeetingRequest req) {
        return ApiResponse.success(service.updateMeeting(id, req), "Meeting updated");
    }

    @DeleteMapping("/archive/meetings/{id}")
    @PreAuthorize(OFFICER)
    public ApiResponse<Void> deleteMeeting(@PathVariable UUID id) {
        service.deleteMeeting(id);
        return ApiResponse.success(null, "Meeting deleted");
    }

    @PostMapping(value = "/archive/meetings/{id}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(OFFICER)
    public ApiResponse<MeetingSummary> uploadCover(@PathVariable UUID id, @RequestPart("file") MultipartFile file) {
        return ApiResponse.success(service.setCover(id, file), "Cover updated");
    }

    @PutMapping("/archive/meetings/{id}/cover/{imageId}")
    @PreAuthorize(OFFICER)
    public ApiResponse<MeetingSummary> chooseCover(@PathVariable UUID id, @PathVariable UUID imageId) {
        return ApiResponse.success(service.chooseCover(id, imageId), "Cover updated");
    }
}
