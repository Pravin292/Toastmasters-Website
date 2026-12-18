package com.rathinam.toastmasters.modules.pathway.progress;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

/** One member's result for one level of one pathway, with where it came from and whether anyone has verified it. */
@Entity
@Table(name = "pathway_level_records")
public class LevelRecordEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "member_id", nullable = false) private UUID memberId;
    @Column(name = "pathway_code", nullable = false, length = 50) private String pathwayCode;
    @Column(name = "level", nullable = false) private int level;
    @Column(name = "completed_on") private LocalDate completedOn;
    @Column(name = "source", nullable = false, length = 30) private String source;
    @Column(name = "source_ref", length = 300) private String sourceRef;
    @Column(name = "verification_status", nullable = false, length = 20) private String verificationStatus;
    @Column(name = "verified_at") private OffsetDateTime verifiedAt;
    @Column(name = "verified_by", length = 100) private String verifiedBy;
    @Column(name = "note", length = 500) private String note;

    public UUID getId() { return id; }
    public UUID getMemberId() { return memberId; }
    public void setMemberId(UUID v) { this.memberId = v; }
    public String getPathwayCode() { return pathwayCode; }
    public void setPathwayCode(String v) { this.pathwayCode = v; }
    public int getLevel() { return level; }
    public void setLevel(int v) { this.level = v; }
    public LocalDate getCompletedOn() { return completedOn; }
    public void setCompletedOn(LocalDate v) { this.completedOn = v; }
    public String getSource() { return source; }
    public void setSource(String v) { this.source = v; }
    public String getSourceRef() { return sourceRef; }
    public void setSourceRef(String v) { this.sourceRef = v; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String v) { this.verificationStatus = v; }
    public OffsetDateTime getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(OffsetDateTime v) { this.verifiedAt = v; }
    public String getVerifiedBy() { return verifiedBy; }
    public void setVerifiedBy(String v) { this.verifiedBy = v; }
    public String getNote() { return note; }
    public void setNote(String v) { this.note = v; }
}
