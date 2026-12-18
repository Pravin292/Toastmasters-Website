package com.rathinam.toastmasters.modules.pathway;

import com.rathinam.toastmasters.modules.pathway.dto.PathwayInfo;

import java.util.List;
import java.util.Optional;

/** The learning paths a member can follow, and the five levels every path has. */
public final class PathwayCatalog {

    public static final List<PathwayInfo> PATHWAYS = List.of(
            new PathwayInfo("DYNAMIC_LEADERSHIP", "Dynamic Leadership", "Lead with energy: motivate people, handle change and run a team with confidence."),
            new PathwayInfo("ENGAGING_HUMOR", "Engaging Humor", "Use humour to connect with an audience and make your message memorable."),
            new PathwayInfo("EFFECTIVE_COACHING", "Effective Coaching", "Help others grow through listening, feedback and mentoring."),
            new PathwayInfo("INNOVATIVE_PLANNING", "Innovative Planning", "Turn ideas into plans: set goals, manage projects and bring people along."),
            new PathwayInfo("LEADERSHIP_DEVELOPMENT", "Leadership Development", "Build core leadership habits, from delegating to giving clear direction."),
            new PathwayInfo("MOTIVATIONAL_STRATEGIES", "Motivational Strategies", "Understand what drives people and inspire them to act."),
            new PathwayInfo("PERSUASIVE_INFLUENCE", "Persuasive Influence", "Make a clear case and influence decisions with integrity."),
            new PathwayInfo("PRESENTATION_MASTERY", "Presentation Mastery", "Sharpen your delivery, structure and stage presence for any audience."),
            new PathwayInfo("STRATEGIC_RELATIONSHIPS", "Strategic Relationships", "Build and keep the professional relationships that open doors."),
            new PathwayInfo("TEAM_COLLABORATION", "Team Collaboration", "Work well in teams: communication, trust and shared goals."),
            new PathwayInfo("VISIONARY_COMMUNICATION", "Visionary Communication", "Share a compelling vision and rally people around it."));

    public static final List<String> LEVELS = List.of(
            "Mastering Fundamentals", "Learning Your Style", "Increasing Knowledge", "Building Skills", "Demonstrating Expertise");

    public static final int MAX_LEVEL = LEVELS.size();

    private PathwayCatalog() {}

    public static Optional<PathwayInfo> find(String code) {
        return code == null ? Optional.empty() : PATHWAYS.stream().filter(p -> p.code().equalsIgnoreCase(code.trim())).findFirst();
    }
}
