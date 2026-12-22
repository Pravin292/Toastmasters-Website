package com.rathinam.toastmasters.modules.site.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.rathinam.toastmasters.common.exception.ResourceNotFoundException;
import com.rathinam.toastmasters.modules.gallery.service.ImageStorage;
import com.rathinam.toastmasters.modules.site.dto.SiteDtos.*;
import com.rathinam.toastmasters.modules.site.entity.CouncilMemberEntity;
import com.rathinam.toastmasters.modules.site.entity.LeadershipTermEntity;
import com.rathinam.toastmasters.modules.site.entity.SiteSettingEntity;
import com.rathinam.toastmasters.modules.site.repository.CouncilMemberRepository;
import com.rathinam.toastmasters.modules.site.repository.LeadershipTermRepository;
import com.rathinam.toastmasters.modules.site.repository.SiteSettingRepository;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.*;

/**
 * The officers' side of the public website. Meetings and albums are the existing records (created in the dashboard's
 * Meetings and Archives screens); this service only decides what of them is public, so nothing is duplicated.
 */
@Service
public class SiteAdminService {

    private static final ZoneId CLUB_ZONE = ZoneId.of("Asia/Kolkata");

    private final NamedParameterJdbcTemplate jdbc;
    private final SiteSettingRepository settings;
    private final LeadershipTermRepository terms;
    private final CouncilMemberRepository council;
    private final ImageStorage storage;
    private final EnquiryService enquiries;
    private final ObjectMapper json;

    public SiteAdminService(NamedParameterJdbcTemplate jdbc, SiteSettingRepository settings, LeadershipTermRepository terms,
                            CouncilMemberRepository council, ImageStorage storage, EnquiryService enquiries, ObjectMapper json) {
        this.jdbc = jdbc;
        this.settings = settings;
        this.terms = terms;
        this.council = council;
        this.storage = storage;
        this.enquiries = enquiries;
        this.json = json;
    }

    // ---------------- overview ----------------

    @Transactional(readOnly = true)
    public Overview overview() {
        long published = count("SELECT count(*) FROM meetings WHERE published");
        long upcoming = count("SELECT count(*) FROM meetings m WHERE m.published AND " + PublicSiteService.UPCOMING);
        long albums = count("SELECT count(*) FROM archive_meetings");
        long publishedAlbums = count("SELECT count(*) FROM archive_meetings WHERE published");
        long photos = count("SELECT count(*) FROM gallery_images");
        Optional<LeadershipTermEntity> current = terms.findFirstByCurrentTrue();
        long councilPublished = current.map(t -> council.countByTermIdAndPublishedTrue(t.getId())).orElse(0L);
        Map<String, SiteSettingEntity> saved = new HashMap<>();
        settings.findAll().forEach(s -> saved.put(s.getKey(), s));
        long awaiting = SiteSettingKeys.ALL.stream().filter(d -> {
            SiteSettingEntity s = saved.get(d.key());
            return s == null || s.getValue() == null || !s.isVerified();
        }).count();
        return new Overview(published, upcoming, albums, publishedAlbums, photos, current.map(LeadershipTermEntity::getLabel).orElse(null),
                councilPublished, enquiries.pendingGuests(), enquiries.totalGuests(), enquiries.pendingContacts(), enquiries.totalContacts(), awaiting);
    }

    // ---------------- settings ----------------

    @Transactional(readOnly = true)
    public List<SettingView> settings() {
        Map<String, SiteSettingEntity> saved = new HashMap<>();
        settings.findAll().forEach(s -> saved.put(s.getKey(), s));
        return SiteSettingKeys.ALL.stream().map(d -> {
            SiteSettingEntity s = saved.get(d.key());
            return new SettingView(d.key(), d.label(), d.group(), d.kind().name(), d.help(),
                    s == null ? null : s.getValue(), s != null && s.isVerified(),
                    s == null ? null : s.getUpdatedAt(), s == null ? null : s.getUpdatedBy());
        }).toList();
    }

    @Transactional
    public SettingView updateSetting(String key, SettingUpdate u) {
        SiteSettingKeys.Definition d = SiteSettingKeys.require(key);
        String value = SiteSettingKeys.validate(d, u.value(), json);
        SiteSettingEntity s = settings.findById(key).orElseGet(() -> {
            SiteSettingEntity n = new SiteSettingEntity();
            n.setKey(key);
            return n;
        });
        s.setValue(value);
        // An empty setting cannot be "verified": there is nothing to show.
        s.setVerified(value != null && u.verified());
        SiteSettingEntity saved = settings.save(s);
        return new SettingView(d.key(), d.label(), d.group(), d.kind().name(), d.help(), saved.getValue(), saved.isVerified(),
                saved.getUpdatedAt(), saved.getUpdatedBy());
    }

    // ---------------- leadership terms and council ----------------

    @Transactional(readOnly = true)
    public List<TermView> terms() {
        return terms.findAllByOrderByCurrentDescStartsOnDescCreatedAtDesc().stream().map(this::termView).toList();
    }

    @Transactional
    public TermView createTerm(TermRequest r) {
        if (terms.existsByLabelIgnoreCase(r.label().strip())) throw new BusinessRuleException("A term called " + r.label().strip() + " already exists");
        LeadershipTermEntity t = new LeadershipTermEntity();
        applyTerm(t, r);
        t.setCurrent(false);
        t = terms.saveAndFlush(t);
        if (r.current()) makeCurrent(t);
        return termView(t);
    }

    @Transactional
    public TermView updateTerm(UUID id, TermRequest r) {
        LeadershipTermEntity t = requireTerm(id);
        if (terms.existsByLabelIgnoreCaseAndIdNot(r.label().strip(), id)) throw new BusinessRuleException("A term called " + r.label().strip() + " already exists");
        applyTerm(t, r);
        if (r.current() && !t.isCurrent()) {
            terms.saveAndFlush(t);
            makeCurrent(t);
        } else {
            if (!r.current()) t.setCurrent(false);
            terms.save(t);
        }
        return termView(t);
    }

    /** Deleting a term removes its council profiles and their photographs. */
    @Transactional
    public void deleteTerm(UUID id) {
        LeadershipTermEntity t = requireTerm(id);
        List<CouncilMemberEntity> members = council.findByTermIdOrderBySortOrderAscCreatedAtAsc(id);
        List<String> files = members.stream().map(CouncilMemberEntity::getPhotoStoredName).filter(Objects::nonNull).toList();
        council.deleteAll(members);
        terms.delete(t);
        terms.flush();
        files.forEach(storage::delete);
    }

    /** The new current term; the previous one moves to the archive of past councils. */
    private void makeCurrent(LeadershipTermEntity t) {
        terms.clearCurrentExcept(t.getId());
        terms.flush();
        t.setCurrent(true);
        terms.saveAndFlush(t);
    }

    @Transactional
    public CouncilMemberView createMember(CouncilMemberRequest r) {
        requireTerm(r.termId());
        CouncilMemberEntity m = new CouncilMemberEntity();
        applyMember(m, r);
        return memberView(council.save(m));
    }

    @Transactional
    public CouncilMemberView updateMember(UUID id, CouncilMemberRequest r) {
        CouncilMemberEntity m = requireMember(id);
        requireTerm(r.termId());
        applyMember(m, r);
        return memberView(council.save(m));
    }

    @Transactional
    public void deleteMember(UUID id) {
        CouncilMemberEntity m = requireMember(id);
        String file = m.getPhotoStoredName();
        council.delete(m);
        council.flush();
        if (file != null) storage.delete(file);
    }

    @Transactional
    public CouncilMemberView setMemberPhoto(UUID id, MultipartFile file) {
        CouncilMemberEntity m = requireMember(id);
        ImageStorage.Stored s = storage.save(file);
        String old = m.getPhotoStoredName();
        m.setPhotoStoredName(s.storedName());
        m.setPhotoContentType(s.contentType());
        CouncilMemberView v = memberView(council.saveAndFlush(m));
        if (old != null) storage.delete(old);
        return v;
    }

    @Transactional
    public CouncilMemberView removeMemberPhoto(UUID id) {
        CouncilMemberEntity m = requireMember(id);
        String old = m.getPhotoStoredName();
        m.setPhotoStoredName(null);
        m.setPhotoContentType(null);
        CouncilMemberView v = memberView(council.saveAndFlush(m));
        if (old != null) storage.delete(old);
        return v;
    }

    /** Officers can see a photograph before it is published. */
    @Transactional(readOnly = true)
    public Optional<Map.Entry<String, Resource>> memberPhoto(UUID id) {
        return council.findById(id).filter(m -> m.getPhotoStoredName() != null).map(m -> {
            Resource r = storage.load(m.getPhotoStoredName());
            return r == null ? null : Map.entry(m.getPhotoContentType(), r);
        });
    }

    // ---------------- meetings: what is public ----------------

    @Transactional(readOnly = true)
    public PublicPage<MeetingPublicationView> meetings(int page, int size) {
        int p = Math.max(page, 0);
        int s = Math.min(Math.max(size, 1), 100);
        long total = count("SELECT count(*) FROM meetings");
        List<MeetingPublicationView> items = jdbc.query("""
                SELECT m.id, m.meeting_number, m.meeting_start, m.theme, m.meeting_type, m.status, m.location, m.published, m.slug,
                       m.highlights, m.announcements, m.special_guests,
                       (SELECT am.id FROM archive_meetings am WHERE am.meeting_id = m.id ORDER BY am.meeting_date DESC LIMIT 1) AS album_id,
                       (SELECT am.title FROM archive_meetings am WHERE am.meeting_id = m.id ORDER BY am.meeting_date DESC LIMIT 1) AS album_title
                FROM meetings m ORDER BY m.meeting_start DESC LIMIT :limit OFFSET :offset""",
                new MapSqlParameterSource("limit", s).addValue("offset", (long) p * s),
                (rs, i) -> new MeetingPublicationView((UUID) rs.getObject("id"), (Integer) rs.getObject("meeting_number"),
                        rs.getObject("meeting_start", OffsetDateTime.class), rs.getString("theme"), rs.getString("meeting_type"),
                        rs.getString("status"), rs.getString("location"), rs.getBoolean("published"), rs.getString("slug"),
                        rs.getString("highlights"), rs.getString("announcements"), rs.getString("special_guests"),
                        (UUID) rs.getObject("album_id"), rs.getString("album_title")));
        return new PublicPage<>(items, p, s, total, (long) (p + 1) * s >= total);
    }

    @Transactional
    public void publishMeeting(UUID id, MeetingPublicationRequest r) {
        Map<String, Object> m = jdbc.query("SELECT meeting_number, meeting_start, theme, slug FROM meetings WHERE id = :id",
                Map.of("id", id), (rs, i) -> {
                    Map<String, Object> row = new HashMap<>();
                    row.put("number", rs.getObject("meeting_number"));
                    row.put("start", rs.getObject("meeting_start", OffsetDateTime.class));
                    row.put("theme", rs.getString("theme"));
                    row.put("slug", rs.getString("slug"));
                    return row;
                }).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("The meeting"));
        String slug = (String) m.get("slug");
        if (slug == null && r.published()) {
            OffsetDateTime start = (OffsetDateTime) m.get("start");
            String base = Slugs.of(start.atZoneSameInstant(CLUB_ZONE).toLocalDate().toString(), "meeting", String.valueOf(m.get("number")), (String) m.get("theme"));
            slug = Slugs.unique(base, candidate -> count("SELECT count(*) FROM meetings WHERE slug = :s", Map.of("s", candidate)) > 0);
        }
        jdbc.update("""
                UPDATE meetings SET published = :published, slug = :slug, highlights = :highlights, announcements = :announcements,
                       special_guests = :guests, updated_at = now() WHERE id = :id""",
                new MapSqlParameterSource("published", r.published()).addValue("slug", slug).addValue("highlights", blankToNull(r.highlights()))
                        .addValue("announcements", blankToNull(r.announcements())).addValue("guests", blankToNull(r.specialGuests())).addValue("id", id));
    }

    // ---------------- albums: what is public ----------------

    @Transactional(readOnly = true)
    public List<AlbumPublicationView> albums() {
        return jdbc.query("""
                SELECT a.id, a.title, a.meeting_date, a.category, a.published, a.slug, a.meeting_id, a.cover_image_id,
                       (SELECT m.meeting_number FROM meetings m WHERE m.id = a.meeting_id) AS meeting_number,
                       (SELECT count(*) FROM gallery_images g WHERE g.archive_meeting_id = a.id) AS photo_count
                FROM archive_meetings a ORDER BY a.meeting_date DESC, a.created_at DESC""", Map.of(),
                (rs, i) -> {
                    UUID cover = (UUID) rs.getObject("cover_image_id");
                    return new AlbumPublicationView((UUID) rs.getObject("id"), rs.getString("title"), rs.getObject("meeting_date", java.time.LocalDate.class),
                            rs.getString("category"), rs.getBoolean("published"), rs.getString("slug"), (UUID) rs.getObject("meeting_id"),
                            (Integer) rs.getObject("meeting_number"), rs.getLong("photo_count"), cover == null ? null : PublicSiteService.imageUrl(cover));
                });
    }

    @Transactional
    public void publishAlbum(UUID id, AlbumPublicationRequest r) {
        Map<String, Object> a = jdbc.query("SELECT title, meeting_date, slug FROM archive_meetings WHERE id = :id", Map.of("id", id), (rs, i) -> {
            Map<String, Object> row = new HashMap<>();
            row.put("title", rs.getString("title"));
            row.put("date", rs.getObject("meeting_date", java.time.LocalDate.class));
            row.put("slug", rs.getString("slug"));
            return row;
        }).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("The album"));
        if (r.meetingId() != null && count("SELECT count(*) FROM meetings WHERE id = :id", Map.of("id", r.meetingId())) == 0) {
            throw new ResourceNotFoundException("The meeting");
        }
        if (r.published() && count("SELECT count(*) FROM gallery_images WHERE archive_meeting_id = :id", Map.of("id", id)) == 0) {
            throw new BusinessRuleException("Add at least one photograph before publishing this album");
        }
        String slug = (String) a.get("slug");
        if (slug == null && r.published()) {
            String base = Slugs.of(String.valueOf(a.get("date")), (String) a.get("title"));
            slug = Slugs.unique(base, candidate -> count("SELECT count(*) FROM archive_meetings WHERE slug = :s", Map.of("s", candidate)) > 0);
        }
        jdbc.update("UPDATE archive_meetings SET published = :published, category = :category, meeting_id = :meeting, slug = :slug, updated_at = now() WHERE id = :id",
                new MapSqlParameterSource("published", r.published()).addValue("category", r.category()).addValue("meeting", r.meetingId())
                        .addValue("slug", slug).addValue("id", id));
    }

    /** An album's photographs in their website order (for arranging them). */
    @Transactional(readOnly = true)
    public List<PublicPhoto> albumImages(UUID albumId) {
        if (count("SELECT count(*) FROM archive_meetings WHERE id = :id", Map.of("id", albumId)) == 0) throw new ResourceNotFoundException("The album");
        return jdbc.query("SELECT id, caption FROM gallery_images WHERE archive_meeting_id = :id ORDER BY sort_order, created_at",
                Map.of("id", albumId), (rs, i) -> new PublicPhoto((UUID) rs.getObject("id"), PublicSiteService.imageUrl((UUID) rs.getObject("id")), rs.getString("caption")));
    }

    /** Sets the order of an album's photographs; photographs not listed keep their place after the listed ones. */
    @Transactional
    public void orderImages(UUID albumId, ImageOrderRequest r) {
        if (count("SELECT count(*) FROM archive_meetings WHERE id = :id", Map.of("id", albumId)) == 0) throw new ResourceNotFoundException("The album");
        jdbc.update("UPDATE gallery_images SET sort_order = 100000 WHERE archive_meeting_id = :album", Map.of("album", albumId));
        List<UUID> ids = r.imageIds();
        for (int i = 0; i < ids.size(); i++) {
            jdbc.update("UPDATE gallery_images SET sort_order = :order WHERE id = :id AND archive_meeting_id = :album",
                    new MapSqlParameterSource("order", i).addValue("id", ids.get(i)).addValue("album", albumId));
        }
    }

    // ---------------- helpers ----------------

    private TermView termView(LeadershipTermEntity t) {
        return new TermView(t.getId(), t.getLabel(), t.getStartsOn(), t.getEndsOn(), t.isCurrent(), t.getPresidentMessage(),
                t.isPresidentMessagePublished(), council.findByTermIdOrderBySortOrderAscCreatedAtAsc(t.getId()).stream()
                .sorted(Comparator.comparing((CouncilMemberEntity m) -> m.getPosition().ordinal()).thenComparing(CouncilMemberEntity::getSortOrder))
                .map(SiteAdminService::memberView).toList());
    }

    static CouncilMemberView memberView(CouncilMemberEntity m) {
        return new CouncilMemberView(m.getId(), m.getTermId(), m.getPosition(), m.getPosition().title(), m.getFullName(), m.getBio(),
                m.getMessage(), m.getLinkedinUrl(), m.getPhotoStoredName() == null ? null : "/site/admin/council/members/" + m.getId() + "/photo",
                m.isPublished(), m.getSortOrder());
    }

    private void applyTerm(LeadershipTermEntity t, TermRequest r) {
        if (r.startsOn() != null && r.endsOn() != null && r.endsOn().isBefore(r.startsOn())) {
            throw new BusinessRuleException("The term cannot end before it starts");
        }
        t.setLabel(r.label().strip());
        t.setStartsOn(r.startsOn());
        t.setEndsOn(r.endsOn());
        t.setPresidentMessage(blankToNull(r.presidentMessage()));
        t.setPresidentMessagePublished(t.getPresidentMessage() != null && r.presidentMessagePublished());
    }

    private void applyMember(CouncilMemberEntity m, CouncilMemberRequest r) {
        m.setTermId(r.termId());
        m.setPosition(r.position());
        m.setFullName(r.fullName().strip());
        m.setBio(blankToNull(r.bio()));
        m.setMessage(blankToNull(r.message()));
        m.setLinkedinUrl(blankToNull(r.linkedinUrl()));
        m.setPublished(r.published());
        m.setSortOrder(r.sortOrder());
    }

    private LeadershipTermEntity requireTerm(UUID id) {
        return terms.findById(id).orElseThrow(() -> new ResourceNotFoundException("The leadership term"));
    }

    private CouncilMemberEntity requireMember(UUID id) {
        return council.findById(id).orElseThrow(() -> new ResourceNotFoundException("The council profile"));
    }

    private long count(String sql) {
        return count(sql, Map.of());
    }

    private long count(String sql, Map<String, ?> params) {
        Long v = jdbc.queryForObject(sql, params, Long.class);
        return v == null ? 0 : v;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
