package com.rathinam.toastmasters.modules.gallery.repository;

import com.rathinam.toastmasters.modules.gallery.entity.GalleryImageEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface GalleryImageRepository extends JpaRepository<GalleryImageEntity, UUID> {

    @Query("""
            select i from GalleryImageEntity i
            where (:meetingId is null or i.archiveMeetingId = :meetingId)
              and lower(coalesce(i.eventName, '')) like :event
              and i.takenOn >= :from
              and i.takenOn <= :to
            order by i.takenOn desc, i.createdAt desc
            """)
    Page<GalleryImageEntity> search(@Param("meetingId") UUID meetingId, @Param("event") String event,
                                    @Param("from") LocalDate from, @Param("to") LocalDate to, Pageable pageable);

    List<GalleryImageEntity> findByArchiveMeetingIdOrderByCreatedAtAsc(UUID archiveMeetingId);

    long countByArchiveMeetingId(UUID archiveMeetingId);

    @Query("select distinct i.eventName from GalleryImageEntity i where i.eventName is not null order by i.eventName")
    List<String> distinctEventNames();
}
