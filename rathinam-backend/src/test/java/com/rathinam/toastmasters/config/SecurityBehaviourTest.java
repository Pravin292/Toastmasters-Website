package com.rathinam.toastmasters.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rathinam.toastmasters.modules.account.service.AccountAdminService;
import com.rathinam.toastmasters.modules.member.dto.MemberResponse;
import com.rathinam.toastmasters.modules.member.service.MemberService;
import com.rathinam.toastmasters.modules.meeting.service.MeetingService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The security contract of the API, checked through the real filter chain with the business services mocked. */
@ActiveProfiles("test")
@SpringBootTest(properties = {"management.health.db.enabled=false", "spring.jpa.hibernate.ddl-auto=none"})
@AutoConfigureMockMvc
class SecurityBehaviourTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    @MockitoBean MemberService memberService;
    @MockitoBean MeetingService meetingService;
    @MockitoBean AccountAdminService accountAdminService;
    @MockitoBean DataSource dataSource;
    @MockitoBean Flyway flyway;

    @Test
    void anonymousRequestsGet401WithAJsonBody() throws Exception {
        mockMvc.perform(get("/api/v1/members"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void aGarbageBearerTokenGets401NotAnEmpty403() throws Exception {
        mockMvc.perform(get("/api/v1/members").header("Authorization", "Bearer garbage"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "MEMBER")
    void aMemberCannotCreateMeetings() throws Exception {
        mockMvc.perform(post("/api/v1/meetings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"meetingNumber\":1,\"meetingStart\":\"2027-01-01T10:00:00+05:30\",\"meetingType\":\"REGULAR\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @WithMockUser(roles = "OFFICER")
    void aJavascriptMeetingLinkIsRejected() throws Exception {
        mockMvc.perform(post("/api/v1/meetings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"meetingNumber\":1,\"meetingStart\":\"2027-01-01T10:00:00+05:30\",\"meetingType\":\"REGULAR\",\"meetingUrl\":\"javascript:alert(1)\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = {"OFFICER", "PRESIDENT"})
    void officersAndPresidentsCannotUseAccountAdministration() throws Exception {
        mockMvc.perform(get("/api/v1/accounts")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void administratorsCanUseAccountAdministration() throws Exception {
        when(accountAdminService.listAccounts()).thenReturn(java.util.List.of());
        mockMvc.perform(get("/api/v1/accounts")).andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "MEMBER")
    void actuatorMetricsAreAdminOnly() throws Exception {
        mockMvc.perform(get("/actuator/metrics")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "MEMBER")
    void aiSummariesAreOfficersOnly() throws Exception {
        mockMvc.perform(post("/api/v1/ai/meetings/{id}/summary", UUID.randomUUID())).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "someone.else@club.org", roles = "MEMBER")
    void aMemberCannotEditAnotherMembersProfile() throws Exception {
        UUID id = UUID.randomUUID();
        MemberResponse target = new MemberResponse();
        target.setId(id);
        target.setEmail("owner@club.org");
        when(memberService.getMemberById(id)).thenReturn(target);
        mockMvc.perform(patch("/api/v1/members/{id}", id).contentType(MediaType.APPLICATION_JSON).content("{\"bio\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "owner@club.org", roles = "MEMBER")
    void aMemberCanEditTheirOwnProfileWithoutOfficerRights() throws Exception {
        UUID id = UUID.randomUUID();
        MemberResponse own = new MemberResponse();
        own.setId(id);
        own.setEmail("owner@club.org");
        when(memberService.getMemberById(id)).thenReturn(own);
        when(memberService.updateMember(org.mockito.ArgumentMatchers.eq(id), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(false))).thenReturn(own);
        mockMvc.perform(patch("/api/v1/members/{id}", id).contentType(MediaType.APPLICATION_JSON).content("{\"bio\":\"hello\"}"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "viewer@club.org", roles = "MEMBER")
    void otherMembersContactDetailsAreHiddenFromAMember() throws Exception {
        MemberResponse other = new MemberResponse();
        other.setId(UUID.randomUUID());
        other.setDisplayName("Other Person");
        other.setEmail("other@club.org");
        other.setPhoneNumber("+91 90000 00000");
        when(memberService.getAllMembers()).thenReturn(java.util.List.of(other));
        mockMvc.perform(get("/api/v1/members"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].displayName").value("Other Person"))
                .andExpect(jsonPath("$.data[0].email").doesNotExist())
                .andExpect(jsonPath("$.data[0].phoneNumber").doesNotExist());
    }

    @Test
    @WithMockUser(roles = "OFFICER")
    void anOfficerSeesContactDetails() throws Exception {
        MemberResponse other = new MemberResponse();
        other.setId(UUID.randomUUID());
        other.setEmail("other@club.org");
        when(memberService.getAllMembers()).thenReturn(java.util.List.of(other));
        mockMvc.perform(get("/api/v1/members")).andExpect(jsonPath("$.data[0].email").value("other@club.org"));
    }

    @Test
    @WithMockUser(roles = "MEMBER")
    void aMalformedIdIsABadRequestNotAServerError() throws Exception {
        mockMvc.perform(get("/api/v1/members/not-a-uuid")).andExpect(status().isBadRequest());
    }
}
