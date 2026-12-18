package com.rathinam.toastmasters.modules.pathway.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.pathway.dto.ChoosePathwayRequest;
import com.rathinam.toastmasters.modules.pathway.dto.EnrollmentResponse;
import com.rathinam.toastmasters.modules.pathway.dto.PathwayCatalogResponse;
import com.rathinam.toastmasters.modules.pathway.service.PathwayService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class PathwayController {

    private static final String OFFICER_OR_SELF =
            "hasAnyRole('ADMIN', 'PRESIDENT', 'OFFICER') or @memberAccess.isSelf(#memberId, authentication)";

    private final PathwayService service;

    public PathwayController(PathwayService service) {
        this.service = service;
    }

    @GetMapping("/pathways")
    public ResponseEntity<ApiResponse<PathwayCatalogResponse>> catalog() {
        return ResponseEntity.ok(ApiResponse.success(service.catalog(), "Pathways retrieved successfully"));
    }

    /** Which pathway and level every member is on: what the club directory shows. */
    @GetMapping("/pathways/enrollments")
    public ResponseEntity<ApiResponse<List<EnrollmentResponse>>> enrollments() {
        return ResponseEntity.ok(ApiResponse.success(service.allEnrollments(), "Pathway enrolments retrieved successfully"));
    }

    @GetMapping("/members/{memberId}/pathway")
    public ResponseEntity<ApiResponse<EnrollmentResponse>> mine(@PathVariable UUID memberId) {
        return ResponseEntity.ok(ApiResponse.success(service.find(memberId).orElse(null), "Pathway retrieved successfully"));
    }

    @PutMapping("/members/{memberId}/pathway")
    @PreAuthorize(OFFICER_OR_SELF)
    public ResponseEntity<ApiResponse<EnrollmentResponse>> choose(
            @PathVariable UUID memberId, @Valid @RequestBody ChoosePathwayRequest request) {
        return ResponseEntity.ok(ApiResponse.success(service.choose(memberId, request.pathwayCode()), "Pathway chosen"));
    }

    @PostMapping("/members/{memberId}/pathway/advance")
    @PreAuthorize(OFFICER_OR_SELF)
    public ResponseEntity<ApiResponse<EnrollmentResponse>> advance(@PathVariable UUID memberId) {
        return ResponseEntity.ok(ApiResponse.success(service.advance(memberId), "Level completed"));
    }

    @DeleteMapping("/members/{memberId}/pathway")
    @PreAuthorize(OFFICER_OR_SELF)
    public ResponseEntity<ApiResponse<Void>> leave(@PathVariable UUID memberId) {
        service.leave(memberId);
        return ResponseEntity.ok(ApiResponse.success(null, "Pathway removed"));
    }
}
