package com.rathinam.toastmasters.modules.member.dto;

import com.rathinam.toastmasters.modules.member.entity.MemberStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public class MemberResponse {

    private UUID id;
    private UUID accountId;
    private com.rathinam.toastmasters.modules.account.entity.AccountRole accountRole;
    private String firstName;
    private String lastName;
    private String displayName;
    private String email;
    private String phoneNumber;
    private String profilePictureUrl;
    private LocalDate joinDate;
    private MemberStatus status;
    private String bio;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String createdBy;
    private String updatedBy;

    public MemberResponse() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public com.rathinam.toastmasters.modules.account.entity.AccountRole getAccountRole() {
        return accountRole;
    }

    public void setAccountRole(com.rathinam.toastmasters.modules.account.entity.AccountRole accountRole) {
        this.accountRole = accountRole;
    }

    public UUID getAccountId() {
        return accountId;
    }

    public void setAccountId(UUID accountId) {
        this.accountId = accountId;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getProfilePictureUrl() {
        return profilePictureUrl;
    }

    public void setProfilePictureUrl(String profilePictureUrl) {
        this.profilePictureUrl = profilePictureUrl;
    }

    public LocalDate getJoinDate() {
        return joinDate;
    }

    public void setJoinDate(LocalDate joinDate) {
        this.joinDate = joinDate;
    }

    public MemberStatus getStatus() {
        return status;
    }

    public void setStatus(MemberStatus status) {
        this.status = status;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public String getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    /** The copy other members see: no email, phone, account link or audit trail. */
    public MemberResponse withoutContactDetails() {
        MemberResponse copy = new MemberResponse();
        copy.setId(id);
        copy.setFirstName(firstName);
        copy.setLastName(lastName);
        copy.setDisplayName(displayName);
        copy.setAccountRole(accountRole);
        copy.setProfilePictureUrl(profilePictureUrl);
        copy.setJoinDate(joinDate);
        copy.setStatus(status);
        copy.setBio(bio);
        return copy;
    }
}
