package com.rathinam.toastmasters.modules.member.dto;

import com.rathinam.toastmasters.modules.member.entity.MemberStatus;
import jakarta.validation.constraints.Email;

import java.time.LocalDate;

public class UpdateMemberRequest {

    private String firstName;

    private String lastName;

    private String displayName;

    @Email(message = "Invalid email format")
    private String email;

    private String phoneNumber;

    @jakarta.validation.constraints.Pattern(regexp = "^$|^https?://[^\\s<>\"']+$", message = "Must be an http or https link")
    @jakarta.validation.constraints.Size(max = 500, message = "Link must not exceed 500 characters")
    private String profilePictureUrl;

    private LocalDate joinDate;

    private MemberStatus status;

    private String bio;

    public UpdateMemberRequest() {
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
}
