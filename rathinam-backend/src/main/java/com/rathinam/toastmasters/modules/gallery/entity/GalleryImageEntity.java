package com.rathinam.toastmasters.modules.gallery.entity;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "gallery_images")
public class GalleryImageEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "archive_meeting_id") private UUID archiveMeetingId;
    @Column(name = "event_name", length = 200) private String eventName;
    @Column(name = "caption", length = 300) private String caption;
    @Column(name = "description", columnDefinition = "TEXT") private String description;
    @Column(name = "taken_on", nullable = false) private LocalDate takenOn;
    @Column(name = "stored_name", nullable = false, unique = true, length = 100) private String storedName;
    @Column(name = "original_name", length = 255) private String originalName;
    @Column(name = "content_type", nullable = false, length = 50) private String contentType;
    @Column(name = "size_bytes", nullable = false) private long sizeBytes;

    public UUID getId() { return id; }
    public UUID getArchiveMeetingId() { return archiveMeetingId; }
    public void setArchiveMeetingId(UUID v) { this.archiveMeetingId = v; }
    public String getEventName() { return eventName; }
    public void setEventName(String v) { this.eventName = v; }
    public String getCaption() { return caption; }
    public void setCaption(String v) { this.caption = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { this.description = v; }
    public LocalDate getTakenOn() { return takenOn; }
    public void setTakenOn(LocalDate v) { this.takenOn = v; }
    public String getStoredName() { return storedName; }
    public void setStoredName(String v) { this.storedName = v; }
    public String getOriginalName() { return originalName; }
    public void setOriginalName(String v) { this.originalName = v; }
    public String getContentType() { return contentType; }
    public void setContentType(String v) { this.contentType = v; }
    public long getSizeBytes() { return sizeBytes; }
    public void setSizeBytes(long v) { this.sizeBytes = v; }
}
