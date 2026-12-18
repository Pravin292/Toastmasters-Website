package com.rathinam.toastmasters.modules.pathway.dto;

import java.util.List;

public record PathwayCatalogResponse(List<PathwayInfo> pathways, List<String> levels) {}
