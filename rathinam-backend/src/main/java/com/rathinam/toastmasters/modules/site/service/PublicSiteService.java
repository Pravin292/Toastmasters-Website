package com.rathinam.toastmasters.modules.site.service;

import com.rathinam.toastmasters.common.exception.ResourceNotFoundException;
import com.rathinam.toastmasters.modules.site.dto.SiteDtos.*;
import com.rathinam.toastmasters.modules.site.entity.CouncilMemberEntity;
import com.rathinam.toastmasters.modules.site.entity.LeadershipTermEntity;
import com.rathinam.toastmasters.modules.site.entity.SiteSettingEntity;
import com.rathinam.toastmasters.modules.site.repository.CouncilMemberRepository;
import com.rathinam.toastmasters.modules.site.repository.LeadershipTermRepository;
import com.rathinam.toastmasters.modules.site.repository.SiteSettingRepository;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * What the public website may read. Every query here returns published records only, and never anything private
 * (no members, accounts, enquiries or online meeting links).
 */
@Service
@Transactional(readOnly = true)
public class PublicSiteService {

    /** A meeting is "upcoming" until it has finished (or three hours after it starts when no end is recorded). */
    static final String UPCOMING = "(m.status IN ('SCHEDULED','IN_PROGRESS') AND COALESCE(m.meeting_end, m.meeting_start + INTERVAL '3 hours') >= now())";

    private static final String MEETING_COLUMNS = """
            m.id, m.meeting_number, m.meeting_start, m.meeting_end, m.theme, m.meeting_type, m.status, m.location,
            m.description, m.slug, m.highlights, m.announcements, m.special_guests,
            alb.slug AS album_slug, alb.cover_image_id AS cover_image_id, %s AS upcoming
            FROM meetings m
            LEFT JOIN LATERAL (SELECT am.id, am.slug, am.cover_image_id FROM archive_meetings am
                               WHERE am.meeting_id = m.id AND am.published ORDER BY am.meeting_date DESC LIMIT 1) alb ON TRUE
            """.formatted(UPCOMING);

    private final NamedParameterJdbcTemplate jdbc;
    private final SiteSettingRepository settings;
    private final LeadershipTermRepository terms;
    private final CouncilMemberRepository council;

    public PublicSiteService(NamedParameterJdbcTemplate jdbc, SiteSettingRepository settings, LeadershipTermRepository terms,
                             CouncilMemberRepository council) {
        this.jdbc = jdbc;
        this.settings = settings;
        this.terms = terms;
        this.council = council;
    }

    // ---------------- settings and stats ----------------

    public Settings settings() {
        Map<String, String> values = new TreeMap<>();
        for (SiteSettingEntity s : settings.findByVerifiedTrue()) {
            if (s.getValue() != null) values.put(s.getKey(), s.getValue());
        }
        return new Settings(values);
    }

    /** Empty unless the club has switched statistics on, so placeholder or demo records are never published as facts. */
    public Optional<PublicStats> stats() {
        boolean on = settings.findById("stats.enabled").filter(SiteSettingEntity::isVerified).map(s -> "true".equals(s.getValue())).orElse(false);
        if (!on) return Optional.empty();
        Long members = jdbc.queryForObject("SELECT count(*) FROM members WHERE status = 'ACTIVE'", Map.of(), Long.class);
        Long held = jdbc.queryForObject("SELECT count(*) FROM meetings WHERE status = 'COMPLETED'", Map.of(), Long.class);
        Long albums = jdbc.queryForObject("SELECT count(*) FROM archive_meetings WHERE published", Map.of(), Long.class);
        return Optional.of(new PublicStats(nz(members), nz(held), nz(albums)));
    }

    // ---------------- meetings ----------------

    public PublicPage<PublicMeeting> meetings(String filter, String query, int page, int size) {
        int p = Math.max(page, 0);
        int s = Math.min(Math.max(size, 1), 48);
        MapSqlParameterSource params = new MapSqlParameterSource();
        StringBuilder where = new StringBuilder(" WHERE m.published AND m.status <> 'CANCELLED'");
        String order = " ORDER BY m.meeting_start DESC";
        switch (filter == null ? "all" : filter) {
            case "upcoming" -> { where.append(" AND ").append(UPCOMING); order = " ORDER BY m.meeting_start ASC"; }
            case "past" -> where.append(" AND NOT ").append(UPCOMING);
            case "special" -> where.append(" AND m.meeting_type = 'SPECIAL'");
            default -> { /* all */ }
        }
        String q = query == null ? "" : query.strip().toLowerCase(Locale.ROOT);
        if (!q.isEmpty()) {
            where.append(" AND (lower(COALESCE(m.theme,'')) LIKE :q OR lower(COALESCE(m.description,'')) LIKE :q OR CAST(m.meeting_number AS TEXT) = :qraw)");
            params.addValue("q", "%" + likeEscape(q) + "%").addValue("qraw", q);
        }
        Long total = jdbc.queryForObject("SELECT count(*) FROM meetings m" + where, params, Long.class);
        params.addValue("limit", s).addValue("offset", (long) p * s);
        List<PublicMeeting> items = jdbc.query("SELECT " + MEETING_COLUMNS + where + order + " LIMIT :limit OFFSET :offset",
                params, (rs, i) -> meeting(rs));
        return new PublicPage<>(items, p, s, nz(total), (long) (p + 1) * s >= nz(total));
    }

    public Optional<PublicMeeting> nextMeeting() {
        return jdbc.query("SELECT " + MEETING_COLUMNS + " WHERE m.published AND " + UPCOMING + " ORDER BY m.meeting_start ASC LIMIT 1",
                Map.of(), (rs, i) -> meeting(rs)).stream().findFirst();
    }

    public PublicMeetingDetail meeting(String slug) {
        List<PublicMeetingDetail> found = jdbc.query("SELECT " + MEETING_COLUMNS + " WHERE m.published AND m.status <> 'CANCELLED' AND m.slug = :slug",
                Map.of("slug", slug), (rs, i) -> {
                    PublicMeeting m = meeting(rs);
                    return new PublicMeetingDetail(m, rs.getString("highlights"), rs.getString("announcements"),
                            rs.getString("special_guests"), List.of());
                });
        PublicMeetingDetail d = found.stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("The meeting"));
        List<PublicPhoto> photos = d.meeting().albumSlug() == null ? List.of() : photosOfAlbum(d.meeting().albumSlug());
        return new PublicMeetingDetail(d.meeting(), d.highlights(), d.announcements(), d.specialGuests(), photos);
    }

    // ---------------- albums ----------------

    private static final String ALBUM_COLUMNS = """
            a.id, a.slug, a.title, a.meeting_date, a.category, a.description, a.cover_image_id,
            (SELECT count(*) FROM gallery_images gi WHERE gi.archive_meeting_id = a.id) AS photo_count,
            (SELECT m.slug FROM meetings m WHERE m.id = a.meeting_id AND m.published) AS meeting_slug
            FROM archive_meetings a
            """;

    public PublicPage<PublicAlbum> albums(String category, int page, int size) {
        int p = Math.max(page, 0);
        int s = Math.min(Math.max(size, 1), 48);
        MapSqlParameterSource params = new MapSqlParameterSource();
        String where = " WHERE a.published";
        if (category != null && !category.isBlank() && !category.equals("ALL")) {
            where += " AND a.category = :category";
            params.addValue("category", category);
        }
        Long total = jdbc.queryForObject("SELECT count(*) FROM archive_meetings a" + where, params, Long.class);
        params.addValue("limit", s).addValue("offset", (long) p * s);
        List<PublicAlbum> items = jdbc.query("SELECT " + ALBUM_COLUMNS + where + " ORDER BY a.meeting_date DESC, a.created_at DESC LIMIT :limit OFFSET :offset",
                params, (rs, i) -> album(rs));
        return new PublicPage<>(items, p, s, nz(total), (long) (p + 1) * s >= nz(total));
    }

    public PublicAlbumDetail album(String slug) {
        PublicAlbum a = jdbc.query("SELECT " + ALBUM_COLUMNS + " WHERE a.published AND a.slug = :slug", Map.of("slug", slug), (rs, i) -> album(rs))
                .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("The album"));
        return new PublicAlbumDetail(a, photosOfAlbum(slug));
    }

    public List<PublicLatestPhoto> latestPhotos(int limit) {
        int n = Math.min(Math.max(limit, 1), 12);
        // One photograph per album (its cover, or else its first), newest albums first.
        return jdbc.query("""
                SELECT gi.id, gi.caption, a.slug, a.title FROM archive_meetings a
                JOIN LATERAL (SELECT g.id, g.caption FROM gallery_images g WHERE g.archive_meeting_id = a.id
                              ORDER BY (g.id = a.cover_image_id) DESC, g.sort_order, g.created_at LIMIT 1) gi ON TRUE
                WHERE a.published ORDER BY a.meeting_date DESC, a.created_at DESC LIMIT :n""",
                Map.of("n", n), (rs, i) -> new PublicLatestPhoto(uuid(rs, "id"), imageUrl(uuid(rs, "id")), rs.getString("caption"),
                        rs.getString("slug"), rs.getString("title")));
    }

    private List<PublicPhoto> photosOfAlbum(String albumSlug) {
        return jdbc.query("""
                SELECT g.id, g.caption FROM gallery_images g JOIN archive_meetings a ON a.id = g.archive_meeting_id
                WHERE a.slug = :slug AND a.published ORDER BY g.sort_order, g.created_at""",
                Map.of("slug", albumSlug), (rs, i) -> new PublicPhoto(uuid(rs, "id"), imageUrl(uuid(rs, "id")), rs.getString("caption")));
    }

    // ---------------- executive council ----------------

    public Optional<PublicCouncil> currentCouncil() {
        return terms.findFirstByCurrentTrue().map(t -> {
            List<PublicCouncilMember> members = publishedMembers(List.of(t.getId())).getOrDefault(t.getId(), List.of());
            String message = t.isPresidentMessagePublished() ? t.getPresidentMessage() : null;
            return new PublicCouncil(term(t), members, message);
        });
    }

    public List<PublicPastCouncil> pastCouncils() {
        List<LeadershipTermEntity> past = terms.findAllByOrderByCurrentDescStartsOnDescCreatedAtDesc().stream()
                .filter(t -> !t.isCurrent()).toList();
        Map<UUID, List<PublicCouncilMember>> byTerm = publishedMembers(past.stream().map(LeadershipTermEntity::getId).toList());
        return past.stream().filter(t -> byTerm.containsKey(t.getId()))
                .map(t -> new PublicPastCouncil(term(t), byTerm.get(t.getId()))).toList();
    }

    /** A council photograph, only for a published profile. */
    public Optional<CouncilMemberEntity> publishedMemberWithPhoto(UUID id) {
        return council.findById(id).filter(CouncilMemberEntity::isPublished).filter(m -> m.getPhotoStoredName() != null);
    }

    private Map<UUID, List<PublicCouncilMember>> publishedMembers(List<UUID> termIds) {
        if (termIds.isEmpty()) return Map.of();
        return council.findByTermIdInAndPublishedTrueOrderBySortOrderAscCreatedAtAsc(termIds).stream()
                .sorted(Comparator.comparing((CouncilMemberEntity m) -> m.getPosition().ordinal()).thenComparing(CouncilMemberEntity::getSortOrder))
                .collect(Collectors.groupingBy(CouncilMemberEntity::getTermId, LinkedHashMap::new, Collectors.mapping(PublicSiteService::member, Collectors.toList())));
    }

    static PublicCouncilMember member(CouncilMemberEntity m) {
        return new PublicCouncilMember(m.getId(), m.getPosition().name(), m.getPosition().title(), m.getFullName(), m.getBio(),
                m.getMessage(), m.getLinkedinUrl(), m.getPhotoStoredName() == null ? null : councilPhotoUrl(m.getId()));
    }

    private static PublicTerm term(LeadershipTermEntity t) {
        return new PublicTerm(t.getLabel(), t.getStartsOn(), t.getEndsOn());
    }

    // ---------------- mapping ----------------

    private static PublicMeeting meeting(ResultSet rs) throws SQLException {
        Integer number = (Integer) rs.getObject("meeting_number");
        String type = rs.getString("meeting_type");
        UUID cover = uuid(rs, "cover_image_id");
        return new PublicMeeting(rs.getString("slug"), number,
                ("SPECIAL".equals(type) ? "Special meeting" : "Club meeting") + (number == null ? "" : " " + number),
                rs.getString("theme"), type, rs.getBoolean("upcoming"),
                rs.getObject("meeting_start", OffsetDateTime.class), rs.getObject("meeting_end", OffsetDateTime.class),
                rs.getString("location"), rs.getString("description"), cover == null ? null : imageUrl(cover), rs.getString("album_slug"));
    }

    private static PublicAlbum album(ResultSet rs) throws SQLException {
        UUID cover = uuid(rs, "cover_image_id");
        return new PublicAlbum(rs.getString("slug"), rs.getString("title"), rs.getObject("meeting_date", java.time.LocalDate.class),
                rs.getString("category"), rs.getString("description"), cover == null ? null : imageUrl(cover),
                rs.getLong("photo_count"), rs.getString("meeting_slug"));
    }

    static String imageUrl(UUID id) {
        return "/gallery/images/" + id + "/file";
    }

    static String councilPhotoUrl(UUID id) {
        return "/public/council/members/" + id + "/photo";
    }

    private static UUID uuid(ResultSet rs, String col) throws SQLException {
        return (UUID) rs.getObject(col);
    }

    private static long nz(Long v) {
        return v == null ? 0 : v;
    }

    static String likeEscape(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
