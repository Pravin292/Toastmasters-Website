package com.rathinam.toastmasters.modules.pathway.repository;

import com.rathinam.toastmasters.modules.pathway.entity.MemberPathwayEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface MemberPathwayRepository extends JpaRepository<MemberPathwayEntity, UUID> {
    Optional<MemberPathwayEntity> findByMemberId(UUID memberId);
}
