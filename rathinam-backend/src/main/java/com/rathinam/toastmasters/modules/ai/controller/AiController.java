package com.rathinam.toastmasters.modules.ai.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.modules.ai.dto.GenerateMeetingSummaryRequest;
import com.rathinam.toastmasters.modules.ai.dto.MeetingSummaryResponse;
import com.rathinam.toastmasters.modules.ai.service.AiMeetingSummaryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/ai")
public class AiController {

    private final AiMeetingSummaryService summaryService;
    private final com.rathinam.toastmasters.config.security.UserRateLimiter rateLimiter;
    private final int requestsPerMinute;

    public AiController(AiMeetingSummaryService summaryService,
                        com.rathinam.toastmasters.config.security.UserRateLimiter rateLimiter,
                        @org.springframework.beans.factory.annotation.Value("${app.security.ai-requests-per-minute:5}") int requestsPerMinute) {
        this.summaryService = summaryService;
        this.rateLimiter = rateLimiter;
        this.requestsPerMinute = requestsPerMinute;
    }

    // Each call spends the club's AI quota, so it is for officers only and limited per person.
    @PostMapping("/meetings/{meetingId}/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'PRESIDENT', 'OFFICER')")
    public ResponseEntity<ApiResponse<MeetingSummaryResponse>> generateMeetingSummary(
            @PathVariable UUID meetingId,
            @RequestBody(required = false) GenerateMeetingSummaryRequest request,
            Authentication authentication) {
        if (!rateLimiter.tryAcquire("ai:" + authentication.getName(), requestsPerMinute)) {
            throw new com.rathinam.toastmasters.common.exception.TooManyRequestsException(
                    "Too many AI summary requests. Please wait a minute and try again.");
        }
        MeetingSummaryResponse response = summaryService.generateMeetingSummary(meetingId, request);
        return ResponseEntity.ok(ApiResponse.success(response, "AI meeting summary generated successfully"));
    }
}
