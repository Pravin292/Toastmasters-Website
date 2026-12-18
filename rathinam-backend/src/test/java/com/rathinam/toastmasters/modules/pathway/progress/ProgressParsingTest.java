package com.rathinam.toastmasters.modules.pathway.progress;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ProgressParsingTest {

    @Test
    void pathwaysAreFoundByNameOrCodeAndUnknownOnesAreRefused() {
        assertEquals("PRESENTATION_MASTERY", ProgressService.findPathway("Presentation Mastery").code());
        assertEquals("PRESENTATION_MASTERY", ProgressService.findPathway("presentation_mastery").code());
        assertEquals("DYNAMIC_LEADERSHIP", ProgressService.findPathway("  Dynamic  Leadership ").code());
        assertNull(ProgressService.findPathway("Magic Beans"));
        assertNull(ProgressService.findPathway(""));
    }

    @Test
    void levelsAreReadFromCommonWritings() {
        assertEquals(3, ProgressService.parseLevel("Level 3"));
        assertEquals(2, ProgressService.parseLevel("L2"));
        assertEquals(5, ProgressService.parseLevel("5"));
        assertNull(ProgressService.parseLevel("Level 9"));
        assertNull(ProgressService.parseLevel(""));
    }

    @Test
    void datesAreReadInSeveralFormatsAndNeverGuessedWhenUnclear() {
        assertEquals(LocalDate.of(2026, 4, 10), ProgressService.parseDate("2026-04-10"));
        assertEquals(LocalDate.of(2026, 4, 10), ProgressService.parseDate("10/04/2026"));
        assertEquals(LocalDate.of(2026, 4, 10), ProgressService.parseDate("10 Apr 2026"));
        assertNull(ProgressService.parseDate("sometime in spring"));
        assertNull(ProgressService.parseDate(""));
    }

    @Test
    void csvHandlesQuotesCommasSemicolonsAndByteOrderMarks() {
        List<List<String>> rows = CsvReader.parse("﻿Name,Pathway\n\"Naidu, Pravin\",\"Dynamic \"\"Lead\"\"\"\n\nA,B\n");
        assertEquals(3, rows.size());
        assertEquals("Naidu, Pravin", rows.get(1).get(0));
        assertEquals("Dynamic \"Lead\"", rows.get(1).get(1));
        assertEquals(List.of("Name", "Pathway"), rows.get(0));
        assertEquals(List.of("a", "b"), CsvReader.parse("a;b\n").get(0));
    }
}
