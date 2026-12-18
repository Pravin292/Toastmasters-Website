package com.rathinam.toastmasters.modules.pathway;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.rathinam.toastmasters.modules.member.exception.MemberNotFoundException;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import com.rathinam.toastmasters.modules.pathway.dto.EnrollmentResponse;
import com.rathinam.toastmasters.modules.pathway.entity.MemberPathwayEntity;
import com.rathinam.toastmasters.modules.pathway.exception.InvalidPathwayException;
import com.rathinam.toastmasters.modules.pathway.repository.MemberPathwayRepository;
import com.rathinam.toastmasters.modules.pathway.service.PathwayService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PathwayServiceTest {

    @Mock MemberPathwayRepository repository;
    @Mock MemberRepository members;
    PathwayService service;
    UUID memberId = UUID.randomUUID();
    MemberPathwayEntity stored;

    @BeforeEach
    void setUp() {
        service = new PathwayService(repository, members);
        when(members.existsById(memberId)).thenReturn(true);
        when(repository.save(any(MemberPathwayEntity.class))).thenAnswer(i -> {
            stored = i.getArgument(0);
            return stored;
        });
        when(repository.findByMemberId(memberId)).thenAnswer(i -> Optional.ofNullable(stored));
    }

    @Test
    void theCatalogueHasTheElevenPathwaysAndFiveLevels() {
        assertEquals(11, service.catalog().pathways().size());
        assertEquals(5, service.catalog().levels().size());
    }

    @Test
    void choosingAPathwayStartsAtLevelOne() {
        EnrollmentResponse r = service.choose(memberId, "presentation_mastery");
        assertEquals("PRESENTATION_MASTERY", r.pathwayCode());
        assertEquals("Presentation Mastery", r.pathwayName());
        assertEquals(1, r.currentLevel());
        assertFalse(r.completed());
    }

    @Test
    void anUnknownPathwayIsRefused() {
        assertThrows(InvalidPathwayException.class, () -> service.choose(memberId, "MAGIC"));
        verify(repository, never()).save(any());
    }

    @Test
    void advancingMovesThroughTheLevelsAndLevelFiveCompletes() {
        service.choose(memberId, "DYNAMIC_LEADERSHIP");
        for (int expected = 2; expected <= 5; expected++) {
            assertEquals(expected, service.advance(memberId).currentLevel());
        }
        EnrollmentResponse done = service.advance(memberId);
        assertTrue(done.completed());
        assertEquals(5, done.currentLevel());
        assertThrows(BusinessRuleException.class, () -> service.advance(memberId));
    }

    @Test
    void switchingPathwayStartsAgainButChoosingTheSameOneKeepsProgress() {
        service.choose(memberId, "DYNAMIC_LEADERSHIP");
        service.advance(memberId);
        assertEquals(2, service.choose(memberId, "DYNAMIC_LEADERSHIP").currentLevel());
        EnrollmentResponse switched = service.choose(memberId, "ENGAGING_HUMOR");
        assertEquals(1, switched.currentLevel());
        assertEquals("ENGAGING_HUMOR", switched.pathwayCode());
    }

    @Test
    void youCannotAdvanceBeforeChoosingAPathway() {
        assertThrows(BusinessRuleException.class, () -> service.advance(memberId));
    }

    @Test
    void unknownMembersAreRefused() {
        UUID ghost = UUID.randomUUID();
        when(members.existsById(ghost)).thenReturn(false);
        assertThrows(MemberNotFoundException.class, () -> service.choose(ghost, "DYNAMIC_LEADERSHIP"));
        assertThrows(MemberNotFoundException.class, () -> service.find(ghost));
    }
}
