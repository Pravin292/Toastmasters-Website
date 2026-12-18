package com.rathinam.toastmasters.modules.member.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.member.dto.MemberStatsResponse;
import com.rathinam.toastmasters.modules.member.service.MemberStatsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/members/stats")
public class MemberStatsController {

    private final MemberStatsService service;

    public MemberStatsController(MemberStatsService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MemberStatsResponse>>> stats() {
        return ResponseEntity.ok(ApiResponse.success(service.allStats(), "Member participation retrieved successfully"));
    }
}
