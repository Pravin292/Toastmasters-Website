package com.rathinam.toastmasters.modules.site.entity;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "guest_registrations")
public class GuestRegistrationEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "full_name", nullable = false, length = 150) private String fullName;
    @Column(name = "email", nullable = false, length = 255) private String email;
    @Column(name = "phone", nullable = false, length = 30) private String phone;
    @Column(name = "department", nullable = false, length = 150) private String department;
    @Column(name = "year_of_study", nullable = false, length = 30) private String yearOfStudy;
    @Column(name = "preferred_date") private LocalDate preferredDate;
    @Column(name = "interest", columnDefinition = "TEXT") private String interest;
    @Column(name = "consent_given", nullable = false) private boolean consentGiven;
    @Enumerated(EnumType.STRING) @Column(name = "status", nullable = false, length = 20) private EnquiryStatus status = EnquiryStatus.PENDING;
    @Column(name = "internal_notes", columnDefinition = "TEXT") private String internalNotes;
    @Embedded private EmailDelivery emailDelivery = new EmailDelivery();

    public UUID getId() { return id; }
    public String getFullName() { return fullName; }
    public void setFullName(String v) { this.fullName = v; }
    public String getEmail() { return email; }
    public void setEmail(String v) { this.email = v; }
    public String getPhone() { return phone; }
    public void setPhone(String v) { this.phone = v; }
    public String getDepartment() { return department; }
    public void setDepartment(String v) { this.department = v; }
    public String getYearOfStudy() { return yearOfStudy; }
    public void setYearOfStudy(String v) { this.yearOfStudy = v; }
    public LocalDate getPreferredDate() { return preferredDate; }
    public void setPreferredDate(LocalDate v) { this.preferredDate = v; }
    public String getInterest() { return interest; }
    public void setInterest(String v) { this.interest = v; }
    public boolean isConsentGiven() { return consentGiven; }
    public void setConsentGiven(boolean v) { this.consentGiven = v; }
    public EnquiryStatus getStatus() { return status; }
    public void setStatus(EnquiryStatus v) { this.status = v; }
    public String getInternalNotes() { return internalNotes; }
    public void setInternalNotes(String v) { this.internalNotes = v; }
    public EmailDelivery getEmailDelivery() {
        if (emailDelivery == null) emailDelivery = new EmailDelivery();
        return emailDelivery;
    }
}
