package com.rathinam.toastmasters.modules.pathway.service;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import com.rathinam.toastmasters.modules.member.exception.MemberNotFoundException;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import com.rathinam.toastmasters.modules.pathway.PathwayCatalog;
import com.rathinam.toastmasters.modules.pathway.dto.EnrollmentResponse;
import com.rathinam.toastmasters.modules.pathway.dto.PathwayCatalogResponse;
import com.rathinam.toastmasters.modules.pathway.dto.PathwayInfo;
import com.rathinam.toastmasters.modules.pathway.entity.MemberPathwayEntity;
import com.rathinam.toastmasters.modules.pathway.exception.InvalidPathwayException;
import com.rathinam.toastmasters.modules.pathway.repository.MemberPathwayRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class PathwayService {

    private final MemberPathwayRepository repository;
    private final MemberRepository members;

    public PathwayService(MemberPathwayRepository repository, MemberRepository members) {
        this.repository = repository;
        this.members = members;
    }

    public PathwayCatalogResponse catalog() {
        return new PathwayCatalogResponse(PathwayCatalog.PATHWAYS, PathwayCatalog.LEVELS);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> allEnrollments() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public Optional<EnrollmentResponse> find(UUID memberId) {
        requireMember(memberId);
        return repository.findByMemberId(memberId).map(this::toResponse);
    }

    /** Start a pathway, or switch to a different one (which starts again at level 1). Choosing the same one changes nothing. */
    @Transactional
    public EnrollmentResponse choose(UUID memberId, String pathwayCode) {
        requireMember(memberId);
        PathwayInfo info = PathwayCatalog.find(pathwayCode).orElseThrow(() -> new InvalidPathwayException(pathwayCode));
        MemberPathwayEntity entity = repository.findByMemberId(memberId).orElseGet(() -> {
            MemberPathwayEntity e = new MemberPathwayEntity();
            e.setMemberId(memberId);
            return e;
        });
        if (!info.code().equals(entity.getPathwayCode())) {
            entity.setPathwayCode(info.code());
            entity.setCurrentLevel(1);
            entity.setCompleted(false);
            entity.setStartedAt(java.time.OffsetDateTime.now());
        }
        return toResponse(repository.save(entity));
    }

    /** Finish the current level. Finishing level 5 completes the pathway. */
    @Transactional
    public EnrollmentResponse advance(UUID memberId) {
        requireMember(memberId);
        MemberPathwayEntity entity = repository.findByMemberId(memberId)
                .orElseThrow(() -> new BusinessRuleException("Choose a pathway first"));
        if (entity.isCompleted()) {
            throw new BusinessRuleException("This pathway is already complete");
        }
        if (entity.getCurrentLevel() >= PathwayCatalog.MAX_LEVEL) {
            entity.setCompleted(true);
        } else {
            entity.setCurrentLevel(entity.getCurrentLevel() + 1);
        }
        return toResponse(repository.save(entity));
    }

    @Transactional
    public void leave(UUID memberId) {
        requireMember(memberId);
        repository.findByMemberId(memberId).ifPresent(repository::delete);
    }

    private void requireMember(UUID memberId) {
        if (!members.existsById(memberId)) {
            throw new MemberNotFoundException(memberId);
        }
    }

    private EnrollmentResponse toResponse(MemberPathwayEntity e) {
        String name = PathwayCatalog.find(e.getPathwayCode()).map(PathwayInfo::name).orElse(e.getPathwayCode());
        int level = Math.min(Math.max(e.getCurrentLevel(), 1), PathwayCatalog.MAX_LEVEL);
        return new EnrollmentResponse(e.getMemberId(), e.getPathwayCode(), name, level,
                PathwayCatalog.LEVELS.get(level - 1), e.isCompleted(), e.getStartedAt());
    }
}
