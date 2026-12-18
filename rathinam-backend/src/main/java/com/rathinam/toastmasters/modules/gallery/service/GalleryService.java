package com.rathinam.toastmasters.modules.gallery.service;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.rathinam.toastmasters.common.exception.ResourceNotFoundException;
import com.rathinam.toastmasters.modules.gallery.dto.GalleryDtos.*;
import com.rathinam.toastmasters.modules.gallery.entity.ArchiveMeetingEntity;
import com.rathinam.toastmasters.modules.gallery.entity.GalleryImageEntity;
import com.rathinam.toastmasters.modules.gallery.repository.ArchiveMeetingRepository;
import com.rathinam.toastmasters.modules.gallery.repository.GalleryImageRepository;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class GalleryService {

    private static final int MAX_FILES_PER_UPLOAD = 30;

    private final GalleryImageRepository images;
    private final ArchiveMeetingRepository meetings;
    private final ImageStorage storage;

    public GalleryService(GalleryImageRepository images, ArchiveMeetingRepository meetings, ImageStorage storage) {
        this.images = images;
        this.meetings = meetings;
        this.storage = storage;
    }

    // ---------------- photographs ----------------

    @Transactional(readOnly = true)
    public ImagePage search(UUID meetingId, String event, LocalDate from, LocalDate to, int page, int size) {
        Page<GalleryImageEntity> p = images.search(meetingId, eventPattern(event), from == null ? LocalDate.of(1900, 1, 1) : from, to == null ? LocalDate.of(2999, 12, 31) : to,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 60)));
        Map<UUID, String> titles = meetingTitles(p.getContent());
        return new ImagePage(p.getContent().stream().map(i -> toImage(i, titles)).toList(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.isLast());
    }

    @Transactional
    public List<ImageResponse> upload(List<MultipartFile> files, UUID meetingId, String eventName, String caption,
                                      String description, LocalDate takenOn) {
        if (files == null || files.isEmpty()) {
            throw new BusinessRuleException("Choose at least one photograph");
        }
        if (files.size() > MAX_FILES_PER_UPLOAD) {
            throw new BusinessRuleException("Upload at most " + MAX_FILES_PER_UPLOAD + " photographs at a time");
        }
        ArchiveMeetingEntity meeting = meetingId == null ? null : requireMeeting(meetingId);
        // validate everything first so a bad file does not leave a half-finished upload
        List<ImageStorage.Stored> stored = new ArrayList<>();
        try {
            for (MultipartFile f : files) {
                stored.add(storage.save(f));
            }
        } catch (RuntimeException e) {
            stored.forEach(s -> storage.delete(s.storedName()));
            throw e;
        }
        List<GalleryImageEntity> saved = new ArrayList<>();
        for (int i = 0; i < files.size(); i++) {
            GalleryImageEntity e = new GalleryImageEntity();
            e.setStoredName(stored.get(i).storedName());
            e.setContentType(stored.get(i).contentType());
            e.setSizeBytes(stored.get(i).size());
            e.setOriginalName(safeName(files.get(i).getOriginalFilename()));
            e.setArchiveMeetingId(meeting == null ? null : meeting.getId());
            e.setEventName(blankToNull(eventName) != null ? blankToNull(eventName) : (meeting != null ? meeting.getTitle() : null));
            e.setCaption(blankToNull(caption));
            e.setDescription(blankToNull(description));
            e.setTakenOn(takenOn != null ? takenOn : (meeting != null ? meeting.getMeetingDate() : LocalDate.now()));
            saved.add(images.save(e));
        }
        Map<UUID, String> titles = meetingTitles(saved);
        return saved.stream().map(i -> toImage(i, titles)).toList();
    }

    @Transactional
    public ImageResponse update(UUID id, UpdateImageRequest req) {
        GalleryImageEntity e = requireImage(id);
        if (req.meetingId() != null) requireMeeting(req.meetingId());
        e.setArchiveMeetingId(req.meetingId());
        e.setEventName(blankToNull(req.eventName()));
        e.setCaption(blankToNull(req.caption()));
        e.setDescription(blankToNull(req.description()));
        if (req.takenOn() != null) e.setTakenOn(req.takenOn());
        GalleryImageEntity saved = images.save(e);
        return toImage(saved, meetingTitles(List.of(saved)));
    }

    @Transactional
    public void delete(UUID id) {
        GalleryImageEntity e = requireImage(id);
        meetings.findAll().stream().filter(m -> id.equals(m.getCoverImageId())).forEach(m -> {
            m.setCoverImageId(null);
            meetings.save(m);
        });
        images.delete(e);
        images.flush();
        storage.delete(e.getStoredName());
    }

    /** The image bytes, for the browser. Returns null if the row or file is gone. */
    @Transactional(readOnly = true)
    public Optional<Map.Entry<GalleryImageEntity, Resource>> file(UUID id) {
        return images.findById(id).map(e -> {
            Resource r = storage.load(e.getStoredName());
            return r == null ? null : Map.entry(e, r);
        });
    }

    @Transactional(readOnly = true)
    public GalleryFilters filters() {
        List<MeetingSummary> all = meetings.findAllByOrderByMeetingDateDesc(PageRequest.of(0, 200)).getContent()
                .stream().map(this::toSummary).toList();
        return new GalleryFilters(images.distinctEventNames(), all);
    }

    // ---------------- meeting archives ----------------

    @Transactional(readOnly = true)
    public MeetingPage listMeetings(int page, int size) {
        Page<ArchiveMeetingEntity> p = meetings.findAllByOrderByMeetingDateDesc(
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 60)));
        return new MeetingPage(p.getContent().stream().map(this::toSummary).toList(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.isLast());
    }

    @Transactional(readOnly = true)
    public MeetingDetail meetingDetail(UUID id) {
        ArchiveMeetingEntity m = requireMeeting(id);
        List<GalleryImageEntity> imgs = images.findByArchiveMeetingIdOrderByCreatedAtAsc(id);
        Map<UUID, String> titles = Map.of(m.getId(), m.getTitle());
        return new MeetingDetail(toSummary(m), imgs.stream().map(i -> toImage(i, titles)).toList());
    }

    @Transactional
    public MeetingSummary createMeeting(MeetingRequest req) {
        checkNumber(req.meetingNumber(), null);
        ArchiveMeetingEntity m = new ArchiveMeetingEntity();
        apply(m, req);
        return toSummary(meetings.save(m));
    }

    @Transactional
    public MeetingSummary updateMeeting(UUID id, MeetingRequest req) {
        ArchiveMeetingEntity m = requireMeeting(id);
        checkNumber(req.meetingNumber(), id);
        apply(m, req);
        return toSummary(meetings.save(m));
    }

    /** Deleting a meeting keeps its photographs in the gallery, just without a meeting. */
    @Transactional
    public void deleteMeeting(UUID id) {
        meetings.delete(requireMeeting(id));
    }

    @Transactional
    public MeetingSummary setCover(UUID meetingId, MultipartFile file) {
        ArchiveMeetingEntity m = requireMeeting(meetingId);
        ImageStorage.Stored s = storage.save(file);
        GalleryImageEntity e = new GalleryImageEntity();
        e.setStoredName(s.storedName());
        e.setContentType(s.contentType());
        e.setSizeBytes(s.size());
        e.setOriginalName(safeName(file.getOriginalFilename()));
        e.setArchiveMeetingId(m.getId());
        e.setEventName(m.getTitle());
        e.setCaption("Cover");
        e.setTakenOn(m.getMeetingDate());
        m.setCoverImageId(images.save(e).getId());
        return toSummary(meetings.save(m));
    }

    @Transactional
    public MeetingSummary chooseCover(UUID meetingId, UUID imageId) {
        ArchiveMeetingEntity m = requireMeeting(meetingId);
        GalleryImageEntity e = requireImage(imageId);
        if (!meetingId.equals(e.getArchiveMeetingId())) {
            throw new BusinessRuleException("That photograph does not belong to this meeting");
        }
        m.setCoverImageId(imageId);
        return toSummary(meetings.save(m));
    }

    // ---------------- helpers ----------------

    private void apply(ArchiveMeetingEntity m, MeetingRequest r) {
        m.setTitle(r.title().trim());
        m.setMeetingDate(r.meetingDate());
        m.setMeetingNumber(r.meetingNumber());
        m.setTheme(blankToNull(r.theme()));
        m.setDescription(blankToNull(r.description()));
    }

    private void checkNumber(Integer number, UUID selfId) {
        if (number == null) return;
        boolean taken = selfId == null ? meetings.existsByMeetingNumber(number) : meetings.existsByMeetingNumberAndIdNot(number, selfId);
        if (taken) throw new BusinessRuleException("There is already an archived meeting numbered " + number);
    }

    private ArchiveMeetingEntity requireMeeting(UUID id) {
        return meetings.findById(id).orElseThrow(() -> new ResourceNotFoundException("The meeting"));
    }

    private GalleryImageEntity requireImage(UUID id) {
        return images.findById(id).orElseThrow(() -> new ResourceNotFoundException("The photograph"));
    }

    private Map<UUID, String> meetingTitles(Collection<GalleryImageEntity> list) {
        Set<UUID> ids = list.stream().map(GalleryImageEntity::getArchiveMeetingId).filter(Objects::nonNull).collect(Collectors.toSet());
        if (ids.isEmpty()) return Map.of();
        return meetings.findAllById(ids).stream().collect(Collectors.toMap(ArchiveMeetingEntity::getId, ArchiveMeetingEntity::getTitle));
    }

    private ImageResponse toImage(GalleryImageEntity i, Map<UUID, String> titles) {
        return new ImageResponse(i.getId(), i.getArchiveMeetingId(), titles.get(i.getArchiveMeetingId()), i.getEventName(),
                i.getCaption(), i.getDescription(), i.getTakenOn(), urlOf(i.getId()), i.getSizeBytes(), i.getCreatedAt());
    }

    private MeetingSummary toSummary(ArchiveMeetingEntity m) {
        return new MeetingSummary(m.getId(), m.getTitle(), m.getMeetingDate(), m.getMeetingNumber(), m.getTheme(),
                m.getDescription(), m.getCoverImageId() == null ? null : urlOf(m.getCoverImageId()),
                images.countByArchiveMeetingId(m.getId()));
    }

    static String urlOf(UUID imageId) {
        return "/gallery/images/" + imageId + "/file";
    }

    /** A LIKE pattern for the event filter; '%' matches everything when there is no filter. */
    private static String eventPattern(String event) {
        String e = blankToNull(event);
        return e == null ? "%" : "%" + e.toLowerCase().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String safeName(String name) {
        if (name == null) return null;
        String n = name.replaceAll("[\\r\\n\\\\/]", "_");
        return n.length() > 255 ? n.substring(0, 255) : n;
    }
}
