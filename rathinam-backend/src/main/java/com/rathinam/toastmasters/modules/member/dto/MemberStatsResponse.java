package com.rathinam.toastmasters.modules.member.dto;

import java.util.UUID;

/** Real participation figures for one member, counted from completed meetings only. */
public record MemberStatsResponse(UUID memberId, long meetingsAttended, long meetingsRecorded,
                                  Double attendanceRate, long speechesGiven) {}
