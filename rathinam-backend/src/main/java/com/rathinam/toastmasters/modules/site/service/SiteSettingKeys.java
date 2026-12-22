package com.rathinam.toastmasters.modules.site.service;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * The website settings officers can edit. A fixed list, so nothing arbitrary can be stored, and each value is checked
 * for its kind. Facts (contact details, schedule, charter date ...) have no default: the public website shows them
 * only after an officer enters and verifies them.
 */
public final class SiteSettingKeys {

    public enum Kind { TEXT, LONG_TEXT, EMAIL, PHONE, URL, DATE, BOOLEAN, FAQ }

    public record Definition(String key, String label, String group, Kind kind, String help) {}

    public static final List<Definition> ALL = List.of(
            // Contact
            new Definition("contact.email", "Official club email", "Contact", Kind.EMAIL, "Shown on Contact and in the footer."),
            new Definition("contact.phone", "Official contact number", "Contact", Kind.PHONE, "Optional. Include the country code, for example +91."),
            // Social
            new Definition("social.instagram", "Instagram", "Social media", Kind.URL, "Full address, for example https://www.instagram.com/..."),
            new Definition("social.linkedin", "LinkedIn", "Social media", Kind.URL, "Full address of the club's LinkedIn page."),
            new Definition("social.youtube", "YouTube", "Social media", Kind.URL, "Full address of the club's channel."),
            new Definition("social.other_label", "Other platform: name", "Social media", Kind.TEXT, "For example WhatsApp community."),
            new Definition("social.other_url", "Other platform: address", "Social media", Kind.URL, "Full address."),
            // Meetings
            new Definition("meetings.day", "Meeting day", "Meeting schedule", Kind.TEXT, "For example Thursday."),
            new Definition("meetings.time", "Meeting time", "Meeting schedule", Kind.TEXT, "For example 4:00 pm to 5:30 pm."),
            new Definition("meetings.venue", "Meeting venue", "Meeting schedule", Kind.TEXT, "Room and building on campus."),
            new Definition("meetings.frequency", "How often", "Meeting schedule", Kind.TEXT, "For example Every week, or Twice a month."),
            // Club facts
            new Definition("club.charter_date", "Charter date", "Club facts", Kind.DATE, "The date the club was chartered, from official records."),
            new Definition("club.number", "Toastmasters club number", "Club facts", Kind.TEXT, "Optional, from Toastmasters International."),
            new Definition("join.eligibility", "Who can join", "Membership", Kind.LONG_TEXT, "The club's actual membership rules."),
            new Definition("join.fees", "Membership fees", "Membership", Kind.LONG_TEXT, "Current club fees and Toastmasters International dues."),
            // Page copy (drafts exist on the website; these replace them once verified)
            new Definition("home.hero_heading", "Home: headline", "Page copy", Kind.TEXT, "Replaces the draft headline when verified."),
            new Definition("home.hero_text", "Home: introduction", "Page copy", Kind.LONG_TEXT, "Replaces the draft text when verified."),
            new Definition("club.intro", "Club introduction", "Page copy", Kind.LONG_TEXT, "The 'More than just public speaking' paragraph."),
            new Definition("about.story", "Our story", "Page copy", Kind.LONG_TEXT, "Club history. Use blank lines between paragraphs."),
            new Definition("about.mission", "Mission", "Page copy", Kind.LONG_TEXT, "Replaces the draft mission when verified."),
            new Definition("about.vision", "Vision", "Page copy", Kind.LONG_TEXT, "Replaces the draft vision when verified."),
            new Definition("faq", "Frequently asked questions", "Page copy", Kind.FAQ, "Questions and answers for the Join Us page."),
            // Switches
            new Definition("stats.enabled", "Show club statistics", "Switches", Kind.BOOLEAN,
                    "Shows active members and meetings held, counted from the club's records. Switch on only when those records are complete."));

    private static final Map<String, Definition> BY_KEY = new LinkedHashMap<>();
    static { ALL.forEach(d -> BY_KEY.put(d.key(), d)); }

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern PHONE = Pattern.compile("^[+0-9 ()-]{7,20}$");
    private static final Pattern DATE = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");

    private SiteSettingKeys() {}

    public static Definition require(String key) {
        Definition d = BY_KEY.get(key);
        if (d == null) throw new BusinessRuleException("Unknown website setting: " + key);
        return d;
    }

    /** Returns the cleaned value, or throws with a message an officer can act on. Blank clears the setting. */
    public static String validate(Definition d, String raw, ObjectMapper json) {
        if (raw == null || raw.isBlank()) return null;
        String v = raw.strip();
        switch (d.kind()) {
            case TEXT -> { if (v.length() > 300 || v.contains("\n")) throw invalid(d, "Keep it to one line of up to 300 characters"); }
            case EMAIL -> { if (!EMAIL.matcher(v).matches()) throw invalid(d, "Enter a valid email address"); }
            case PHONE -> { if (!PHONE.matcher(v).matches()) throw invalid(d, "Enter a valid phone number"); }
            case URL -> { if (!v.startsWith("https://") || v.length() > 300 || v.contains(" ")) throw invalid(d, "Enter a full address starting with https://"); }
            case DATE -> { if (!DATE.matcher(v).matches()) throw invalid(d, "Use the format YYYY-MM-DD"); }
            case BOOLEAN -> { if (!v.equals("true") && !v.equals("false")) throw invalid(d, "Use true or false"); }
            case FAQ -> {
                try {
                    JsonNode n = json.readTree(v);
                    if (!n.isArray()) throw invalid(d, "Expected a list of questions");
                    for (JsonNode item : n) {
                        if (!item.hasNonNull("q") || !item.hasNonNull("a") || item.get("q").asText().isBlank() || item.get("a").asText().isBlank()) {
                            throw invalid(d, "Every question needs both a question and an answer");
                        }
                    }
                } catch (BusinessRuleException e) {
                    throw e;
                } catch (Exception e) {
                    throw invalid(d, "The questions could not be read");
                }
            }
            case LONG_TEXT -> { /* free text, length checked by the request */ }
        }
        return v;
    }

    private static BusinessRuleException invalid(Definition d, String why) {
        return new BusinessRuleException(d.label() + ": " + why);
    }
}
