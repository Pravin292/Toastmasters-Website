package com.rathinam.toastmasters.modules.site.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.site.dto.SiteDtos.*;
import com.rathinam.toastmasters.modules.site.entity.EnquiryStatus;
import com.rathinam.toastmasters.modules.site.service.EnquiryService;
import com.rathinam.toastmasters.modules.site.service.SiteAdminService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Managing the public website. Officers, the President and administrators only. */
@RestController
@RequestMapping("/api/v1/site/admin")
@PreAuthorize("hasAnyRole('ADMIN', 'PRESIDENT', 'OFFICER')")
public class SiteAdminController {

    private final SiteAdminService admin;
    private final EnquiryService enquiries;

    public SiteAdminController(SiteAdminService admin, EnquiryService enquiries) {
        this.admin = admin;
        this.enquiries = enquiries;
    }

    @GetMapping("/overview")
    public ApiResponse<Overview> overview() {
        return ApiResponse.success(admin.overview(), "Overview retrieved");
    }

    // ----- settings -----

    @GetMapping("/settings")
    public ApiResponse<List<SettingView>> settings() {
        return ApiResponse.success(admin.settings(), "Settings retrieved");
    }

    @PutMapping("/settings/{key}")
    public ApiResponse<SettingView> updateSetting(@PathVariable String key, @Valid @RequestBody SettingUpdate req) {
        return ApiResponse.success(admin.updateSetting(key, req), "Setting saved");
    }

    // ----- executive council -----

    @GetMapping("/terms")
    public ApiResponse<List<TermView>> terms() {
        return ApiResponse.success(admin.terms(), "Terms retrieved");
    }

    @PostMapping("/terms")
    public ResponseEntity<ApiResponse<TermView>> createTerm(@Valid @RequestBody TermRequest req) {
        return new ResponseEntity<>(ApiResponse.success(admin.createTerm(req), "Term created"), HttpStatus.CREATED);
    }

    @PutMapping("/terms/{id}")
    public ApiResponse<TermView> updateTerm(@PathVariable UUID id, @Valid @RequestBody TermRequest req) {
        return ApiResponse.success(admin.updateTerm(id, req), "Term saved");
    }

    @DeleteMapping("/terms/{id}")
    public ApiResponse<Void> deleteTerm(@PathVariable UUID id) {
        admin.deleteTerm(id);
        return ApiResponse.success(null, "Term deleted");
    }

    @PostMapping("/council/members")
    public ResponseEntity<ApiResponse<CouncilMemberView>> createMember(@Valid @RequestBody CouncilMemberRequest req) {
        return new ResponseEntity<>(ApiResponse.success(admin.createMember(req), "Profile created"), HttpStatus.CREATED);
    }

    @PutMapping("/council/members/{id}")
    public ApiResponse<CouncilMemberView> updateMember(@PathVariable UUID id, @Valid @RequestBody CouncilMemberRequest req) {
        return ApiResponse.success(admin.updateMember(id, req), "Profile saved");
    }

    @DeleteMapping("/council/members/{id}")
    public ApiResponse<Void> deleteMember(@PathVariable UUID id) {
        admin.deleteMember(id);
        return ApiResponse.success(null, "Profile deleted");
    }

    @PostMapping(value = "/council/members/{id}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<CouncilMemberView> uploadPhoto(@PathVariable UUID id, @RequestPart("file") MultipartFile file) {
        return ApiResponse.success(admin.setMemberPhoto(id, file), "Photograph saved");
    }

    @DeleteMapping("/council/members/{id}/photo")
    public ApiResponse<CouncilMemberView> removePhoto(@PathVariable UUID id) {
        return ApiResponse.success(admin.removeMemberPhoto(id), "Photograph removed");
    }

    @GetMapping("/council/members/{id}/photo")
    public ResponseEntity<Resource> photo(@PathVariable UUID id) {
        return admin.memberPhoto(id)
                .map(e -> ResponseEntity.ok().contentType(MediaType.parseMediaType(e.getKey()))
                        .cacheControl(CacheControl.noStore()).header("X-Content-Type-Options", "nosniff").body(e.getValue()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // ----- meetings and albums on the website -----

    @GetMapping("/meetings")
    public ApiResponse<PublicPage<MeetingPublicationView>> meetings(@RequestParam(defaultValue = "0") int page,
                                                                    @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.success(admin.meetings(page, size), "Meetings retrieved");
    }

    @PutMapping("/meetings/{id}/publication")
    public ApiResponse<Void> publishMeeting(@PathVariable UUID id, @Valid @RequestBody MeetingPublicationRequest req) {
        admin.publishMeeting(id, req);
        return ApiResponse.success(null, req.published() ? "Meeting published" : "Meeting saved and hidden from the website");
    }

    @GetMapping("/albums")
    public ApiResponse<List<AlbumPublicationView>> albums() {
        return ApiResponse.success(admin.albums(), "Albums retrieved");
    }

    @PutMapping("/albums/{id}/publication")
    public ApiResponse<Void> publishAlbum(@PathVariable UUID id, @Valid @RequestBody AlbumPublicationRequest req) {
        admin.publishAlbum(id, req);
        return ApiResponse.success(null, req.published() ? "Album published" : "Album saved and hidden from the website");
    }

    @GetMapping("/albums/{id}/images")
    public ApiResponse<List<PublicPhoto>> albumImages(@PathVariable UUID id) {
        return ApiResponse.success(admin.albumImages(id), "Photographs retrieved");
    }

    @PutMapping("/albums/{id}/order")
    public ApiResponse<Void> orderImages(@PathVariable UUID id, @Valid @RequestBody ImageOrderRequest req) {
        admin.orderImages(id, req);
        return ApiResponse.success(null, "Order saved");
    }

    // ----- enquiries -----

    @GetMapping("/guest-registrations")
    public ApiResponse<PublicPage<GuestRegistrationView>> guests(@RequestParam(required = false) String q,
                                                                 @RequestParam(required = false) EnquiryStatus status,
                                                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                                 @RequestParam(defaultValue = "0") int page,
                                                                 @RequestParam(defaultValue = "25") int size) {
        return ApiResponse.success(enquiries.guestRegistrations(q, status, from, to, page, size), "Registrations retrieved");
    }

    @PatchMapping("/guest-registrations/{id}")
    public ApiResponse<GuestRegistrationView> updateGuest(@PathVariable UUID id, @Valid @RequestBody EnquiryUpdate req) {
        return ApiResponse.success(enquiries.updateGuest(id, req), "Registration updated");
    }

    @PostMapping("/guest-registrations/{id}/resend-email")
    public ApiResponse<GuestRegistrationView> resendGuestEmail(@PathVariable UUID id) {
        GuestRegistrationView v = enquiries.resendGuestEmail(id);
        return ApiResponse.success(v, v.delivery().status() == com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus.SENT
                ? "Email sent" : "The email could not be sent: " + v.delivery().lastError());
    }

    @GetMapping(value = "/guest-registrations/export", produces = "text/csv")
    public ResponseEntity<byte[]> exportGuests(@RequestParam(required = false) String q, @RequestParam(required = false) EnquiryStatus status,
                                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return csv("guest-registrations.csv", enquiries.guestCsv(q, status, from, to));
    }

    @GetMapping("/contact-enquiries")
    public ApiResponse<PublicPage<ContactEnquiryView>> contacts(@RequestParam(required = false) String q,
                                                                @RequestParam(required = false) EnquiryStatus status,
                                                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                                @RequestParam(defaultValue = "0") int page,
                                                                @RequestParam(defaultValue = "25") int size) {
        return ApiResponse.success(enquiries.contactEnquiries(q, status, from, to, page, size), "Messages retrieved");
    }

    @PatchMapping("/contact-enquiries/{id}")
    public ApiResponse<ContactEnquiryView> updateContact(@PathVariable UUID id, @Valid @RequestBody EnquiryUpdate req) {
        return ApiResponse.success(enquiries.updateContact(id, req), "Message updated");
    }

    @PostMapping("/contact-enquiries/{id}/resend-email")
    public ApiResponse<ContactEnquiryView> resendContactEmail(@PathVariable UUID id) {
        ContactEnquiryView v = enquiries.resendContactEmail(id);
        return ApiResponse.success(v, v.delivery().status() == com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus.SENT
                ? "Email sent" : "The email could not be sent: " + v.delivery().lastError());
    }

    @GetMapping("/email-settings")
    public ApiResponse<EmailSettingsView> emailSettings() {
        return ApiResponse.success(enquiries.emailSettings(), "Email settings retrieved");
    }

    @GetMapping(value = "/contact-enquiries/export", produces = "text/csv")
    public ResponseEntity<byte[]> exportContacts(@RequestParam(required = false) String q, @RequestParam(required = false) EnquiryStatus status,
                                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return csv("contact-enquiries.csv", enquiries.contactCsv(q, status, from, to));
    }

    private static ResponseEntity<byte[]> csv(String name, String body) {
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .cacheControl(CacheControl.noStore())
                .body(("﻿" + body).getBytes(StandardCharsets.UTF_8));
    }
}
