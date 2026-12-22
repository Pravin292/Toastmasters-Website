package com.rathinam.toastmasters.modules.site.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.gallery.service.ImageStorage;
import com.rathinam.toastmasters.modules.site.dto.SiteDtos.*;
import com.rathinam.toastmasters.modules.site.service.EnquiryService;
import com.rathinam.toastmasters.modules.site.service.PublicSiteService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

/**
 * The public website's API. Open to everyone (see SecurityConfig): it only ever returns published records, and its
 * two forms only accept submissions. Nothing here reveals members, accounts or enquiries.
 */
@RestController
@RequestMapping("/api/v1/public")
public class PublicSiteController {

    private final PublicSiteService site;
    private final EnquiryService enquiries;
    private final ImageStorage storage;

    public PublicSiteController(PublicSiteService site, EnquiryService enquiries, ImageStorage storage) {
        this.site = site;
        this.enquiries = enquiries;
        this.storage = storage;
    }

    @GetMapping("/settings")
    public ApiResponse<Settings> settings() {
        return ApiResponse.success(site.settings(), "Settings retrieved");
    }

    @GetMapping("/stats")
    public ApiResponse<PublicStats> stats() {
        return ApiResponse.success(site.stats().orElse(null), "Statistics retrieved");
    }

    @GetMapping("/meetings")
    public ApiResponse<PublicPage<PublicMeeting>> meetings(@RequestParam(defaultValue = "all") String filter,
                                                           @RequestParam(required = false) String q,
                                                           @RequestParam(defaultValue = "0") int page,
                                                           @RequestParam(defaultValue = "9") int size) {
        return ApiResponse.success(site.meetings(filter, q, page, size), "Meetings retrieved");
    }

    @GetMapping("/meetings/next")
    public ApiResponse<PublicMeeting> nextMeeting() {
        return ApiResponse.success(site.nextMeeting().orElse(null), "Next meeting retrieved");
    }

    @GetMapping("/meetings/{slug}")
    public ApiResponse<PublicMeetingDetail> meeting(@PathVariable String slug) {
        return ApiResponse.success(site.meeting(slug), "Meeting retrieved");
    }

    @GetMapping("/albums")
    public ApiResponse<PublicPage<PublicAlbum>> albums(@RequestParam(required = false) String category,
                                                       @RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.success(site.albums(category, page, size), "Albums retrieved");
    }

    @GetMapping("/albums/{slug}")
    public ApiResponse<PublicAlbumDetail> album(@PathVariable String slug) {
        return ApiResponse.success(site.album(slug), "Album retrieved");
    }

    @GetMapping("/photos/latest")
    public ApiResponse<List<PublicLatestPhoto>> latestPhotos(@RequestParam(defaultValue = "4") int limit) {
        return ApiResponse.success(site.latestPhotos(limit), "Photographs retrieved");
    }

    @GetMapping("/council")
    public ApiResponse<PublicCouncil> council() {
        return ApiResponse.success(site.currentCouncil().orElse(null), "Council retrieved");
    }

    @GetMapping("/council/past")
    public ApiResponse<List<PublicPastCouncil>> pastCouncils() {
        return ApiResponse.success(site.pastCouncils(), "Past councils retrieved");
    }

    @GetMapping("/council/members/{id}/photo")
    public ResponseEntity<Resource> councilPhoto(@PathVariable UUID id) {
        return site.publishedMemberWithPhoto(id)
                .map(m -> {
                    Resource r = storage.load(m.getPhotoStoredName());
                    if (r == null) return ResponseEntity.notFound().<Resource>build();
                    return ResponseEntity.ok()
                            .contentType(MediaType.parseMediaType(m.getPhotoContentType()))
                            .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic())
                            .header("X-Content-Type-Options", "nosniff")
                            .body(r);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/guest-registrations")
    public ResponseEntity<ApiResponse<Void>> registerGuest(@Valid @RequestBody GuestRegistrationRequest req, HttpServletRequest http) {
        enquiries.registerGuest(req, http.getRemoteAddr());
        return new ResponseEntity<>(ApiResponse.success(null,
                "Thank you for your interest in Rathinam Toastmasters! Your enquiry has been received. Our team will get in touch with you soon."),
                HttpStatus.CREATED);
    }

    @PostMapping("/contact-enquiries")
    public ResponseEntity<ApiResponse<Void>> contact(@Valid @RequestBody ContactRequest req, HttpServletRequest http) {
        enquiries.contact(req, http.getRemoteAddr());
        return new ResponseEntity<>(ApiResponse.success(null,
                "Thank you for reaching out to Rathinam Toastmasters. Your message has been received."), HttpStatus.CREATED);
    }
}
