package com.rathinam.toastmasters.modules.site.repository;

import com.rathinam.toastmasters.modules.site.entity.LeadershipTermEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LeadershipTermRepository extends JpaRepository<LeadershipTermEntity, UUID> {
    Optional<LeadershipTermEntity> findFirstByCurrentTrue();
    List<LeadershipTermEntity> findAllByOrderByCurrentDescStartsOnDescCreatedAtDesc();
    boolean existsByLabelIgnoreCase(String label);
    boolean existsByLabelIgnoreCaseAndIdNot(String label, UUID id);

    @Modifying
    @Query("update LeadershipTermEntity t set t.current = false where t.current = true and t.id <> :keep")
    int clearCurrentExcept(@Param("keep") UUID keep);
}
