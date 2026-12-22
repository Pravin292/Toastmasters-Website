package com.rathinam.toastmasters.modules.site.entity;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "contact_enquiries")
public class ContactEnquiryEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "full_name", nullable = false, length = 150) private String fullName;
    @Column(name = "email", nullable = false, length = 255) private String email;
    @Enumerated(EnumType.STRING) @Column(name = "subject", nullable = false, length = 30) private EnquirySubject subject;
    @Column(name = "message", nullable = false, columnDefinition = "TEXT") private String message;
    @Enumerated(EnumType.STRING) @Column(name = "status", nullable = false, length = 20) private EnquiryStatus status = EnquiryStatus.PENDING;
    @Column(name = "internal_notes", columnDefinition = "TEXT") private String internalNotes;
    @Embedded private EmailDelivery emailDelivery = new EmailDelivery();

    public UUID getId() { return id; }
    public String getFullName() { return fullName; }
    public void setFullName(String v) { this.fullName = v; }
    public String getEmail() { return email; }
    public void setEmail(String v) { this.email = v; }
    public EnquirySubject getSubject() { return subject; }
    public void setSubject(EnquirySubject v) { this.subject = v; }
    public String getMessage() { return message; }
    public void setMessage(String v) { this.message = v; }
    public EnquiryStatus getStatus() { return status; }
    public void setStatus(EnquiryStatus v) { this.status = v; }
    public String getInternalNotes() { return internalNotes; }
    public void setInternalNotes(String v) { this.internalNotes = v; }
    public EmailDelivery getEmailDelivery() {
        if (emailDelivery == null) emailDelivery = new EmailDelivery();
        return emailDelivery;
    }
}
