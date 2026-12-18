package com.rathinam.toastmasters.modules.member.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.member.service.MemberPhotoService;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/members/{memberId}/photo")
public class MemberPhotoController {

    private static final String OFFICER_OR_SELF =
            "hasAnyRole('ADMIN', 'PRESIDENT', 'OFFICER') or @memberAccess.isSelf(#memberId, authentication)";

    private final MemberPhotoService service;

    public MemberPhotoController(MemberPhotoService service) {
        this.service = service;
    }

    /** Members change their own photograph; officers can change anyone's. */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(OFFICER_OR_SELF)
    public ApiResponse<Map<String, String>> upload(@PathVariable UUID memberId, @RequestPart("file") MultipartFile file) {
        return ApiResponse.success(Map.of("url", service.upload(memberId, file)), "Photo updated");
    }

    @DeleteMapping
    @PreAuthorize(OFFICER_OR_SELF)
    public ApiResponse<Void> remove(@PathVariable UUID memberId) {
        service.remove(memberId);
        return ApiResponse.success(null, "Photo removed");
    }

    /** The picture, for img tags (they cannot send a token). */
    @GetMapping
    public ResponseEntity<Resource> photo(@PathVariable UUID memberId) {
        MemberPhotoService.ImageFile f = service.file(memberId);
        if (f == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .body(f.resource());
    }
}
