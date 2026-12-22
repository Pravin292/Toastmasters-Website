package com.rathinam.toastmasters.modules.site.repository;

import com.rathinam.toastmasters.modules.site.entity.CouncilMemberEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface CouncilMemberRepository extends JpaRepository<CouncilMemberEntity, UUID> {
    List<CouncilMemberEntity> findByTermIdOrderBySortOrderAscCreatedAtAsc(UUID termId);
    List<CouncilMemberEntity> findByTermIdInAndPublishedTrueOrderBySortOrderAscCreatedAtAsc(Collection<UUID> termIds);
    long countByTermIdAndPublishedTrue(UUID termId);
}
