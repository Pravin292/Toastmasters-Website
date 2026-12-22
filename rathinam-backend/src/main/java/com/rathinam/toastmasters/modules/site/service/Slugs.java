package com.rathinam.toastmasters.modules.site.service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;

/** Clean, readable URL segments: "2026-12-18-meeting-42-finding-your-voice". */
final class Slugs {

    private Slugs() {}

    static String of(String... parts) {
        StringBuilder b = new StringBuilder();
        for (String p : parts) {
            if (p == null || p.isBlank()) continue;
            if (!b.isEmpty()) b.append('-');
            b.append(p);
        }
        String s = Normalizer.normalize(b.toString(), Normalizer.Form.NFKD).replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-+|-+$)", "");
        if (s.length() > 120) s = s.substring(0, 120).replaceAll("-+$", "");
        return s.isEmpty() ? "item" : s;
    }

    /** Adds -2, -3 ... until the slug is free. */
    static String unique(String base, Predicate<String> taken) {
        String s = base;
        for (int i = 2; taken.test(s); i++) s = base + "-" + i;
        return s;
    }
}
