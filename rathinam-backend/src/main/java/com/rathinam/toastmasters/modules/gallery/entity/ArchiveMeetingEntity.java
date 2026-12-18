package com.rathinam.toastmasters.modules.gallery.entity;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "archive_meetings")
public class ArchiveMeetingEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "title", nullable = false, length = 200) private String title;
    @Column(name = "meeting_date", nullable = false) private LocalDate meetingDate;
    @Column(name = "meeting_number") private Integer meetingNumber;
    @Column(name = "theme", length = 255) private String theme;
    @Column(name = "description", columnDefinition = "TEXT") private String description;
    @Column(name = "cover_image_id") private UUID coverImageId;

    public UUID getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String v) { this.title = v; }
    public LocalDate getMeetingDate() { return meetingDate; }
    public void setMeetingDate(LocalDate v) { this.meetingDate = v; }
    public Integer getMeetingNumber() { return meetingNumber; }
    public void setMeetingNumber(Integer v) { this.meetingNumber = v; }
    public String getTheme() { return theme; }
    public void setTheme(String v) { this.theme = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { this.description = v; }
    public UUID getCoverImageId() { return coverImageId; }
    public void setCoverImageId(UUID v) { this.coverImageId = v; }
}
