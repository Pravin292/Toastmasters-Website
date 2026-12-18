package com.rathinam.toastmasters.modules.member.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.config.security.MemberAccessPolicy;
import com.rathinam.toastmasters.modules.member.dto.CreateMemberRequest;
import com.rathinam.toastmasters.modules.member.dto.MemberResponse;
import com.rathinam.toastmasters.modules.member.dto.UpdateMemberRequest;
import com.rathinam.toastmasters.modules.member.service.MemberService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/members")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MemberResponse>>> getAllMembers(Authentication authentication) {
        List<MemberResponse> response = memberService.getAllMembers().stream()
                .map(m -> visibleTo(m, authentication))
                .toList();
        return ResponseEntity.ok(ApiResponse.success(response, "Member profiles retrieved successfully"));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'PRESIDENT', 'OFFICER')")
    public ResponseEntity<ApiResponse<MemberResponse>> createMember(@Valid @RequestBody CreateMemberRequest request) {
        MemberResponse response = memberService.createMember(request);
        return new ResponseEntity<>(ApiResponse.success(response, "Member profile created successfully"), HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MemberResponse>> getMemberById(@PathVariable UUID id, Authentication authentication) {
        MemberResponse response = visibleTo(memberService.getMemberById(id), authentication);
        return ResponseEntity.ok(ApiResponse.success(response, "Member profile retrieved successfully"));
    }

    /**
     * Officers may change anything. A member may change only their own name, phone, photo and bio:
     * status, join date and email are ignored for them (email is also their login, so only an officer changes it).
     */
    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<MemberResponse>> updateMember(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateMemberRequest request,
            Authentication authentication) {
        boolean officer = MemberAccessPolicy.isOfficer(authentication);
        MemberResponse existing = memberService.getMemberById(id);
        if (!officer && !isOwner(existing, authentication)) {
            throw new AccessDeniedException("You do not have permission to modify this member profile");
        }
        MemberResponse response = memberService.updateMember(id, request, officer);
        return ResponseEntity.ok(ApiResponse.success(response, "Member profile updated successfully"));
    }

    private static boolean isOwner(MemberResponse member, Authentication authentication) {
        return authentication != null && member.getEmail() != null
                && member.getEmail().equalsIgnoreCase(authentication.getName());
    }

    private static MemberResponse visibleTo(MemberResponse member, Authentication authentication) {
        return MemberAccessPolicy.isOfficer(authentication) || isOwner(member, authentication)
                ? member
                : member.withoutContactDetails();
    }
}
