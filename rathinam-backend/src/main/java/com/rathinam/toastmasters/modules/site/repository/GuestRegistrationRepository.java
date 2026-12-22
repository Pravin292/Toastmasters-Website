package com.rathinam.toastmasters.modules.site.repository;

import com.rathinam.toastmasters.modules.site.entity.EnquiryStatus;
import com.rathinam.toastmasters.modules.site.entity.GuestRegistrationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.UUID;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

public interface GuestRegistrationRepository extends JpaRepository<GuestRegistrationEntity, UUID> {
    boolean existsByEmailIgnoreCaseAndCreatedAtAfter(String email, LocalDateTime since);
    long countByStatus(EnquiryStatus status);

    /** Officers' search: free text over name, email and department; optional status and date range. */
    @Query("""
            select g from GuestRegistrationEntity g
            where (:q = '%' or lower(g.fullName) like :q or lower(g.email) like :q or lower(g.department) like :q)
              and g.status in :statuses
              and g.createdAt >= :from and g.createdAt < :to
            order by g.createdAt desc""")
    Page<GuestRegistrationEntity> search(@Param("q") String q, @Param("statuses") Collection<EnquiryStatus> statuses, @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to, Pageable pageable);

    /** Submissions whose notification email is due: pending, past their wait, and not older than {@code since}. */
    @Query("""
            select e from GuestRegistrationEntity e
            where e.emailDelivery.status = com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus.PENDING
              and (e.emailDelivery.nextAttemptAt is null or e.emailDelivery.nextAttemptAt <= :now)
              and e.createdAt >= :since
            order by e.createdAt asc""")
    List<GuestRegistrationEntity> findDueEmails(@Param("now") LocalDateTime now, @Param("since") LocalDateTime since, Pageable pageable);

    /** Claims one due row for sending: succeeds (returns 1) only if nobody else has claimed it since it was read. */
    @Modifying
    @Transactional
    @Query("""
            update GuestRegistrationEntity e set e.emailDelivery.nextAttemptAt = :until
            where e.id = :id
              and e.emailDelivery.status = com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus.PENDING
              and e.emailDelivery.nextAttemptAt = :seen""")
    int claimEmail(@Param("id") UUID id, @Param("seen") LocalDateTime seen, @Param("until") LocalDateTime until);

    /** The same claim, for a due row that has no scheduled time. */
    @Modifying
    @Transactional
    @Query("""
            update GuestRegistrationEntity e set e.emailDelivery.nextAttemptAt = :until
            where e.id = :id
              and e.emailDelivery.status = com.rathinam.toastmasters.modules.site.entity.EmailDeliveryStatus.PENDING
              and e.emailDelivery.nextAttemptAt is null""")
    int claimUnscheduledEmail(@Param("id") UUID id, @Param("until") LocalDateTime until);
}
