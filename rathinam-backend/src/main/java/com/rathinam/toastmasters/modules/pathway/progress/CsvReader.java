package com.rathinam.toastmasters.modules.pathway.progress;

import java.util.ArrayList;
import java.util.List;

/** A small RFC-4180 reader (quoted fields, doubled quotes, commas or semicolons, BOM). */
final class CsvReader {
    private CsvReader() {}

    static List<List<String>> parse(String text) {
        if (text.startsWith("﻿")) text = text.substring(1);
        char sep = text.lines().findFirst().map(l -> l.chars().filter(c -> c == ';').count() > l.chars().filter(c -> c == ',').count() ? ';' : ',').orElse(',');
        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (quoted) {
                if (c == '"') {
                    if (i + 1 < text.length() && text.charAt(i + 1) == '"') { cur.append('"'); i++; } else quoted = false;
                } else cur.append(c);
            } else if (c == '"') quoted = true;
            else if (c == sep) { row.add(cur.toString().trim()); cur.setLength(0); }
            else if (c == '\n' || c == '\r') {
                if (c == '\r' && i + 1 < text.length() && text.charAt(i + 1) == '\n') i++;
                row.add(cur.toString().trim()); cur.setLength(0);
                if (row.stream().anyMatch(s -> !s.isEmpty())) rows.add(row);
                row = new ArrayList<>();
            } else cur.append(c);
        }
        row.add(cur.toString().trim());
        if (row.stream().anyMatch(s -> !s.isEmpty())) rows.add(row);
        return rows;
    }
}
