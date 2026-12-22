package com.rathinam.toastmasters.modules.site.entity;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "council_members")
public class CouncilMemberEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "term_id", nullable = false) private UUID termId;
    @Enumerated(EnumType.STRING) @Column(name = "position", nullable = false, length = 40) private CouncilPosition position;
    @Column(name = "full_name", nullable = false, length = 150) private String fullName;
    @Column(name = "bio", columnDefinition = "TEXT") private String bio;
    @Column(name = "message", columnDefinition = "TEXT") private String message;
    @Column(name = "linkedin_url", length = 300) private String linkedinUrl;
    @Column(name = "photo_stored_name", length = 100) private String photoStoredName;
    @Column(name = "photo_content_type", length = 50) private String photoContentType;
    @Column(name = "published", nullable = false) private boolean published;
    @Column(name = "sort_order", nullable = false) private int sortOrder;

    public UUID getId() { return id; }
    public UUID getTermId() { return termId; }
    public void setTermId(UUID v) { this.termId = v; }
    public CouncilPosition getPosition() { return position; }
    public void setPosition(CouncilPosition v) { this.position = v; }
    public String getFullName() { return fullName; }
    public void setFullName(String v) { this.fullName = v; }
    public String getBio() { return bio; }
    public void setBio(String v) { this.bio = v; }
    public String getMessage() { return message; }
    public void setMessage(String v) { this.message = v; }
    public String getLinkedinUrl() { return linkedinUrl; }
    public void setLinkedinUrl(String v) { this.linkedinUrl = v; }
    public String getPhotoStoredName() { return photoStoredName; }
    public void setPhotoStoredName(String v) { this.photoStoredName = v; }
    public String getPhotoContentType() { return photoContentType; }
    public void setPhotoContentType(String v) { this.photoContentType = v; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean v) { this.published = v; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int v) { this.sortOrder = v; }
}
