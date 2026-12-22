package com.rathinam.toastmasters.modules.site.entity;

/** The seven offices of a Toastmasters club executive committee, in their official order. */
public enum CouncilPosition {
    PRESIDENT("President"),
    VP_EDUCATION("Vice President Education"),
    VP_MEMBERSHIP("Vice President Membership"),
    VP_PUBLIC_RELATIONS("Vice President Public Relations"),
    SECRETARY("Secretary"),
    TREASURER("Treasurer"),
    SERGEANT_AT_ARMS("Sergeant at Arms");

    private final String title;

    CouncilPosition(String title) { this.title = title; }

    public String title() { return title; }
}
