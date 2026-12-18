package com.rathinam.toastmasters.modules.pathway.progress;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LevelRecordRepository extends JpaRepository<LevelRecordEntity, UUID> {
    Optional<LevelRecordEntity> findByMemberIdAndPathwayCodeAndLevel(UUID memberId, String pathwayCode, int level);
    List<LevelRecordEntity> findByMemberId(UUID memberId);
    List<LevelRecordEntity> findByVerificationStatusOrderByUpdatedAtDesc(String status);
}
