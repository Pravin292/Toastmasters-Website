package com.rathinam.toastmasters.modules.site.entity;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "leadership_terms")
public class LeadershipTermEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "label", nullable = false, length = 60) private String label;
    @Column(name = "starts_on") private LocalDate startsOn;
    @Column(name = "ends_on") private LocalDate endsOn;
    @Column(name = "is_current", nullable = false) private boolean current;
    @Column(name = "president_message", columnDefinition = "TEXT") private String presidentMessage;
    @Column(name = "president_message_published", nullable = false) private boolean presidentMessagePublished;

    public UUID getId() { return id; }
    public String getLabel() { return label; }
    public void setLabel(String v) { this.label = v; }
    public LocalDate getStartsOn() { return startsOn; }
    public void setStartsOn(LocalDate v) { this.startsOn = v; }
    public LocalDate getEndsOn() { return endsOn; }
    public void setEndsOn(LocalDate v) { this.endsOn = v; }
    public boolean isCurrent() { return current; }
    public void setCurrent(boolean v) { this.current = v; }
    public String getPresidentMessage() { return presidentMessage; }
    public void setPresidentMessage(String v) { this.presidentMessage = v; }
    public boolean isPresidentMessagePublished() { return presidentMessagePublished; }
    public void setPresidentMessagePublished(boolean v) { this.presidentMessagePublished = v; }
}
