package com.rathinam.toastmasters.modules.member.service;

import com.rathinam.toastmasters.modules.member.dto.MemberStatsResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class MemberStatsService {

    private static final String SQL = """
            SELECT m.id,
              (SELECT COUNT(*) FROM attendance a JOIN meetings mt ON mt.id = a.meeting_id
                WHERE a.member_id = m.id AND mt.status = 'COMPLETED' AND a.status = 'PRESENT') AS attended,
              (SELECT COUNT(*) FROM attendance a JOIN meetings mt ON mt.id = a.meeting_id
                WHERE a.member_id = m.id AND mt.status = 'COMPLETED' AND a.status IN ('PRESENT', 'ABSENT')) AS recorded,
              (SELECT COUNT(*) FROM meeting_role_assignments x
                 JOIN role_definitions r ON r.id = x.role_definition_id
                 JOIN meetings mt ON mt.id = x.meeting_id
                WHERE x.member_id = m.id AND mt.status = 'COMPLETED' AND LOWER(r.name) = 'speaker') AS speeches
            FROM members m
            """;

    private final JdbcTemplate jdbc;

    public MemberStatsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<MemberStatsResponse> allStats() {
        return jdbc.query(SQL, (rs, i) -> {
            long attended = rs.getLong("attended");
            long recorded = rs.getLong("recorded");
            Double rate = recorded == 0 ? null : Math.round(attended * 1000.0 / recorded) / 10.0;
            return new MemberStatsResponse(rs.getObject("id", UUID.class), attended, recorded, rate, rs.getLong("speeches"));
        });
    }
}
