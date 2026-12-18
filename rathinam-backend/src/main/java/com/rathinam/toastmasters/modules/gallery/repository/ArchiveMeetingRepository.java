package com.rathinam.toastmasters.modules.gallery.repository;

import com.rathinam.toastmasters.modules.gallery.entity.ArchiveMeetingEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ArchiveMeetingRepository extends JpaRepository<ArchiveMeetingEntity, UUID> {
    Page<ArchiveMeetingEntity> findAllByOrderByMeetingDateDesc(Pageable pageable);
    boolean existsByMeetingNumber(Integer meetingNumber);
    boolean existsByMeetingNumberAndIdNot(Integer meetingNumber, UUID id);
}
