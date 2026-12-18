package com.rathinam.toastmasters.modules.pathway.progress;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.rathinam.toastmasters.common.exception.ResourceNotFoundException;
import com.rathinam.toastmasters.modules.member.entity.MemberEntity;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import com.rathinam.toastmasters.modules.pathway.PathwayCatalog;
import com.rathinam.toastmasters.modules.pathway.dto.PathwayInfo;
import com.rathinam.toastmasters.modules.pathway.entity.MemberPathwayEntity;
import com.rathinam.toastmasters.modules.pathway.progress.ProgressDtos.*;
import com.rathinam.toastmasters.modules.pathway.repository.MemberPathwayRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Member-wise Pathways progress. The rule that matters: a level is shown as COMPLETED only when a record for it has
 * been verified. What a member reports about themselves, and what an import could not confirm, is shown as NOT_VERIFIED.
 */
@Service
public class ProgressService {

    private static final int LEVELS = PathwayCatalog.MAX_LEVEL;
    private static final List<DateTimeFormatter> DATE_FORMATS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE, DateTimeFormatter.ofPattern("d/M/uuuu"), DateTimeFormatter.ofPattern("d-M-uuuu"),
            DateTimeFormatter.ofPattern("d MMM uuuu", Locale.ENGLISH), DateTimeFormatter.ofPattern("d-MMM-uuuu", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("MMM d, uuuu", Locale.ENGLISH));

    private final LevelRecordRepository records;
    private final ImportBatchRepository batches;
    private final MemberRepository members;
    private final MemberPathwayRepository enrolments;

    public ProgressService(LevelRecordRepository records, ImportBatchRepository batches, MemberRepository members,
                           MemberPathwayRepository enrolments) {
        this.records = records;
        this.batches = batches;
        this.members = members;
        this.enrolments = enrolments;
    }

    // ---------------- dashboard ----------------

    /** Officers see every member; a member sees only their own row (educational records are not public). */
    @Transactional(readOnly = true)
    public Dashboard dashboard(String callerEmail, boolean officer) {
        Map<UUID, MemberEntity> byId = members.findAll().stream().collect(Collectors.toMap(MemberEntity::getId, m -> m));
        Map<UUID, MemberPathwayEntity> enrolled = enrolments.findAll().stream().collect(Collectors.toMap(MemberPathwayEntity::getMemberId, e -> e));
        Map<UUID, List<LevelRecordEntity>> recs = records.findAll().stream().collect(Collectors.groupingBy(LevelRecordEntity::getMemberId));

        UUID callerId = members.findByEmailIgnoreCase(callerEmail).map(MemberEntity::getId).orElse(null);
        Set<UUID> ids = new LinkedHashSet<>(enrolled.keySet());
        ids.addAll(recs.keySet());
        // The president and officers see the whole club, including members with nothing recorded yet.
        if (officer) {
            byId.values().stream().filter(m -> m.getStatus() == com.rathinam.toastmasters.modules.member.entity.MemberStatus.ACTIVE)
                    .forEach(m -> ids.add(m.getId()));
        }

        List<MemberProgress> rows = new ArrayList<>();
        for (UUID id : ids) {
            MemberEntity m = byId.get(id);
            if (m == null || (!officer && !id.equals(callerId))) continue;
            rows.add(build(m, enrolled.get(id), recs.getOrDefault(id, List.of())));
        }
        rows.sort(Comparator.comparing(MemberProgress::memberName, String.CASE_INSENSITIVE_ORDER));

        int completed = rows.stream().mapToInt(MemberProgress::completedLevels).sum();
        int done = (int) rows.stream().filter(MemberProgress::pathwayComplete).count();
        int pending = officer ? records.findByVerificationStatusOrderByUpdatedAtDesc("NEEDS_REVIEW").size() : 0;
        Summary s = new Summary(rows.size(), (int) rows.stream().filter(r -> r.pathwayCode() != null).count(), completed, done,
                rows.size() * LEVELS, rows.isEmpty() ? 0 : Math.round(completed * 100f / (rows.size() * LEVELS)), pending);
        return new Dashboard(s, rows);
    }

    private MemberProgress build(MemberEntity m, MemberPathwayEntity enrolment, List<LevelRecordEntity> recs) {
        String code = enrolment != null ? enrolment.getPathwayCode() : recs.stream()
                .filter(r -> "VERIFIED".equals(r.getVerificationStatus()))
                .collect(Collectors.groupingBy(LevelRecordEntity::getPathwayCode, Collectors.counting()))
                .entrySet().stream().max(Map.Entry.comparingByValue()).map(Map.Entry::getKey)
                .orElse(recs.isEmpty() ? null : recs.get(0).getPathwayCode());

        Map<Integer, LevelRecordEntity> forPath = new HashMap<>();
        for (LevelRecordEntity r : recs) if (r.getPathwayCode().equals(code)) forPath.put(r.getLevel(), r);

        int highestVerified = forPath.values().stream().filter(r -> "VERIFIED".equals(r.getVerificationStatus()))
                .mapToInt(LevelRecordEntity::getLevel).max().orElse(0);
        int reported = enrolment == null ? 0 : (enrolment.isCompleted() ? LEVELS + 1 : enrolment.getCurrentLevel());
        int inProgress = Math.max(reported, highestVerified + 1);

        List<LevelView> levels = new ArrayList<>();
        for (int l = 1; l <= LEVELS; l++) {
            LevelRecordEntity r = forPath.get(l);
            if (r != null) {
                LevelState st = switch (r.getVerificationStatus()) {
                    case "VERIFIED" -> LevelState.COMPLETED;
                    case "NEEDS_REVIEW" -> LevelState.NEEDS_REVIEW;
                    default -> LevelState.NOT_VERIFIED;
                };
                levels.add(new LevelView(l, st, r.getCompletedOn(), r.getSource(), r.getSourceRef(), r.getVerifiedAt(), r.getId()));
            } else if (enrolment != null && l < reported && l < inProgress) {
                levels.add(new LevelView(l, LevelState.NOT_VERIFIED, null, "Self-reported", null, null, null));
            } else if (code != null && l == inProgress) {
                levels.add(new LevelView(l, LevelState.IN_PROGRESS, null, null, null, null, null));
            } else {
                levels.add(new LevelView(l, LevelState.NOT_STARTED, null, null, null, null, null));
            }
        }
        int completed = (int) levels.stream().filter(v -> v.state() == LevelState.COMPLETED).count();
        boolean review = levels.stream().anyMatch(v -> v.state() == LevelState.NEEDS_REVIEW);
        String status = completed == LEVELS ? "Completed" : review ? "Needs review"
                : (completed > 0 || code != null) ? "In progress" : "Not started";
        OffsetDateTime last = forPath.values().stream().map(LevelRecordEntity::getVerifiedAt).filter(Objects::nonNull)
                .max(Comparator.naturalOrder()).orElse(null);
        String pathwayName = code == null ? null : PathwayCatalog.find(code).map(PathwayInfo::name).orElse(code);
        return new MemberProgress(m.getId(), nameOf(m), code, pathwayName, levels, completed, highestVerified,
                completed == LEVELS, status, last);
    }

    // ---------------- records ----------------

    /** An officer records a level they have verified. Replaces an earlier record for the same level. */
    @Transactional
    public MemberProgress verifyLevel(RecordRequest req, String by) {
        MemberEntity m = members.findById(req.memberId()).orElseThrow(() -> new ResourceNotFoundException("The member"));
        PathwayInfo info = PathwayCatalog.find(req.pathwayCode()).orElseThrow(() -> new BusinessRuleException("Unknown pathway"));
        LevelRecordEntity r = records.findByMemberIdAndPathwayCodeAndLevel(m.getId(), info.code(), req.level()).orElseGet(LevelRecordEntity::new);
        r.setMemberId(m.getId());
        r.setPathwayCode(info.code());
        r.setLevel(req.level());
        r.setCompletedOn(req.completedOn());
        r.setSource("MANUAL");
        r.setSourceRef(blank(req.sourceRef()));
        r.setNote(blank(req.note()));
        markVerified(r, by);
        records.save(r);
        return forMember(m);
    }

    @Transactional
    public void deleteRecord(UUID id) {
        records.delete(records.findById(id).orElseThrow(() -> new ResourceNotFoundException("The record")));
    }

    @Transactional(readOnly = true)
    public List<ReviewItem> reviewQueue() {
        Map<UUID, MemberEntity> byId = members.findAll().stream().collect(Collectors.toMap(MemberEntity::getId, m -> m));
        List<LevelRecordEntity> pending = new ArrayList<>(records.findByVerificationStatusOrderByUpdatedAtDesc("NEEDS_REVIEW"));
        pending.addAll(records.findByVerificationStatusOrderByUpdatedAtDesc("NOT_VERIFIED"));
        return pending.stream().map(r -> new ReviewItem(r.getId(), r.getMemberId(),
                byId.containsKey(r.getMemberId()) ? nameOf(byId.get(r.getMemberId())) : "Unknown", pathwayName(r.getPathwayCode()),
                r.getLevel(), r.getCompletedOn(), r.getSource(), r.getSourceRef(), r.getNote(), r.getVerificationStatus())).toList();
    }

    /** An officer has checked a flagged or unverified record against the official source. */
    @Transactional
    public void confirm(UUID recordId, String by) {
        LevelRecordEntity r = records.findById(recordId).orElseThrow(() -> new ResourceNotFoundException("The record"));
        markVerified(r, by);
        records.save(r);
    }

    private MemberProgress forMember(MemberEntity m) {
        return build(m, enrolments.findByMemberId(m.getId()).orElse(null), records.findByMemberId(m.getId()));
    }

    private void markVerified(LevelRecordEntity r, String by) {
        r.setVerificationStatus("VERIFIED");
        r.setVerifiedAt(OffsetDateTime.now());
        r.setVerifiedBy(by);
    }

    // ---------------- import ----------------

    /**
     * Imports a report an officer exported from Toastmasters (CSV). Columns are found by their headings: a name and/or
     * email, the pathway, the level, and optionally the completion date. Rows that name nobody in the club are returned,
     * never guessed at. A row that disagrees with a record already held is flagged for review, not overwritten.
     *
     * @param official true when the file is the official report, so confirmed levels are VERIFIED; otherwise they are
     *                 stored NOT_VERIFIED until someone confirms them
     */
    @Transactional
    public ImportResult importCsv(MultipartFile file, String sourceName, boolean official, String by) {
        if (file == null || file.isEmpty()) throw new BusinessRuleException("Choose a CSV file");
        if (file.getSize() > 1_000_000) throw new BusinessRuleException("The file is larger than 1 MB");
        List<List<String>> rows;
        try {
            rows = CsvReader.parse(new String(file.getBytes(), StandardCharsets.UTF_8));
        } catch (java.io.IOException e) {
            throw new BusinessRuleException("The file could not be read");
        }
        if (rows.size() < 2) throw new BusinessRuleException("The file has no data rows");
        if (rows.size() > 5001) throw new BusinessRuleException("The file has more than 5000 rows");

        List<String> head = rows.get(0).stream().map(h -> h.toLowerCase(Locale.ROOT).replaceAll("[^a-z]", "")).toList();
        int cName = col(head, "name", "membername", "fullname", "member");
        int cEmail = col(head, "email", "emailaddress");
        int cPath = col(head, "pathway", "path", "pathwayname", "program");
        int cLevel = col(head, "level", "levelcompleted", "completedlevel");
        int cDate = col(head, "completiondate", "completedon", "completed", "date", "dateawarded", "awarddate");
        if ((cName < 0 && cEmail < 0) || cPath < 0 || cLevel < 0) {
            throw new BusinessRuleException("The file needs columns for the member (name or email), the pathway and the level");
        }

        List<MemberEntity> all = members.findAll();
        Map<String, MemberEntity> byEmail = new HashMap<>();
        Map<String, List<MemberEntity>> byName = new HashMap<>();
        for (MemberEntity m : all) {
            if (m.getEmail() != null) byEmail.put(m.getEmail().toLowerCase(Locale.ROOT), m);
            for (String n : new HashSet<>(List.of(nameOf(m), (m.getFirstName() + " " + m.getLastName())))) {
                byName.computeIfAbsent(norm(n), k -> new ArrayList<>()).add(m);
            }
        }

        int created = 0, unchanged = 0, review = 0;
        List<UnmatchedRow> unmatched = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        String ref = sourceName + " · " + LocalDate.now();

        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            int line = i + 1;
            String name = cell(row, cName), email = cell(row, cEmail);

            MemberEntity m = null;
            String why = null;
            if (!email.isEmpty()) m = byEmail.get(email.toLowerCase(Locale.ROOT));
            if (m == null && !name.isEmpty()) {
                List<MemberEntity> hits = byName.getOrDefault(norm(name), List.of()).stream().distinct().toList();
                if (hits.size() == 1) m = hits.get(0);
                else if (hits.size() > 1) why = "More than one member has this name";
            }
            if (m == null) {
                unmatched.add(new UnmatchedRow(line, name, email, why != null ? why : "No member in the club matches"));
                continue;
            }
            PathwayInfo path = findPathway(cell(row, cPath));
            Integer level = parseLevel(cell(row, cLevel));
            if (path == null || level == null) {
                unmatched.add(new UnmatchedRow(line, name, email, path == null ? "Unknown pathway '" + cell(row, cPath) + "'" : "Level not understood: '" + cell(row, cLevel) + "'"));
                continue;
            }
            LocalDate date = cDate < 0 ? null : parseDate(cell(row, cDate));
            if (!seen.add(m.getId() + "|" + path.code() + "|" + level)) { unchanged++; continue; } // same row twice in the file

            LevelRecordEntity existing = records.findByMemberIdAndPathwayCodeAndLevel(m.getId(), path.code(), level).orElse(null);
            if (existing == null) {
                LevelRecordEntity r = new LevelRecordEntity();
                r.setMemberId(m.getId());
                r.setPathwayCode(path.code());
                r.setLevel(level);
                r.setCompletedOn(date);
                r.setSource("CSV_IMPORT");
                r.setSourceRef(ref);
                if (official) markVerified(r, by); else r.setVerificationStatus("NOT_VERIFIED");
                records.save(r);
                created++;
            } else if (date != null && existing.getCompletedOn() != null && !existing.getCompletedOn().equals(date)) {
                existing.setVerificationStatus("NEEDS_REVIEW");
                existing.setNote("Conflict: held " + existing.getCompletedOn() + " (" + existing.getSource() + "), import says " + date + " (" + ref + ")");
                records.save(existing);
                review++;
            } else {
                if (existing.getCompletedOn() == null && date != null) { existing.setCompletedOn(date); records.save(existing); }
                unchanged++;
            }
        }

        ImportBatchEntity b = new ImportBatchEntity();
        b.setSourceName(sourceName);
        b.setFileName(file.getOriginalFilename() == null ? null : file.getOriginalFilename().replaceAll("[\\r\\n]", "_"));
        b.setRowsRead(rows.size() - 1);
        b.setRowsCreated(created);
        b.setRowsUnchanged(unchanged);
        b.setRowsForReview(review);
        b.setRowsUnmatched(unmatched.size());
        b.setImportedBy(by);
        batches.save(b);
        return new ImportResult(b.getId(), rows.size() - 1, created, unchanged, review, unmatched);
    }

    @Transactional(readOnly = true)
    public List<BatchView> history() {
        return batches.findTop20ByOrderByCreatedAtDesc().stream().map(b -> new BatchView(b.getId(), b.getSourceName(),
                b.getFileName(), b.getRowsRead(), b.getRowsCreated(), b.getRowsUnchanged(), b.getRowsForReview(),
                b.getRowsUnmatched(), b.getImportedBy(), b.getCreatedAt())).toList();
    }

    // ---------------- parsing helpers ----------------

    static PathwayInfo findPathway(String raw) {
        String t = raw.trim();
        if (t.isEmpty()) return null;
        Optional<PathwayInfo> byCode = PathwayCatalog.find(t.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "_"));
        if (byCode.isPresent()) return byCode.get();
        return PathwayCatalog.PATHWAYS.stream().filter(p -> norm(p.name()).equals(norm(t))).findFirst().orElse(null);
    }

    static Integer parseLevel(String raw) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("([1-5])").matcher(raw);
        if (raw.isBlank() || !m.find()) return null;
        return Integer.parseInt(m.group(1));
    }

    static LocalDate parseDate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        for (DateTimeFormatter f : DATE_FORMATS) {
            try { return LocalDate.parse(raw.trim(), f); } catch (DateTimeParseException ignored) { /* try the next */ }
        }
        return null;
    }

    private static int col(List<String> head, String... names) {
        for (String n : names) { int i = head.indexOf(n); if (i >= 0) return i; }
        return -1;
    }

    private static String cell(List<String> row, int i) { return i < 0 || i >= row.size() ? "" : row.get(i).trim(); }
    private static String norm(String s) { return s == null ? "" : s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", ""); }
    private static String blank(String s) { return s == null || s.isBlank() ? null : s.trim(); }
    private static String pathwayName(String code) { return PathwayCatalog.find(code).map(PathwayInfo::name).orElse(code); }

    private static String nameOf(MemberEntity m) {
        String d = m.getDisplayName();
        return d != null && !d.isBlank() ? d : (m.getFirstName() + " " + m.getLastName()).trim();
    }
}
