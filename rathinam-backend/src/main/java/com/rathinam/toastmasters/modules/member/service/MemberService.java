package com.rathinam.toastmasters.modules.member.service;

import com.rathinam.toastmasters.modules.member.dto.CreateMemberRequest;
import com.rathinam.toastmasters.modules.member.dto.MemberResponse;
import com.rathinam.toastmasters.modules.member.dto.UpdateMemberRequest;
import com.rathinam.toastmasters.modules.member.entity.MemberEntity;
import com.rathinam.toastmasters.modules.member.exception.DuplicateEmailException;
import com.rathinam.toastmasters.modules.member.exception.MemberNotFoundException;
import com.rathinam.toastmasters.modules.member.mapper.MemberMapper;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MemberService {

    private final MemberRepository memberRepository;
    private final MemberMapper memberMapper;
    private final com.rathinam.toastmasters.modules.account.repository.AccountRepository accountRepository;

    public MemberService(MemberRepository memberRepository, MemberMapper memberMapper,
                         com.rathinam.toastmasters.modules.account.repository.AccountRepository accountRepository) {
        this.memberRepository = memberRepository;
        this.memberMapper = memberMapper;
        this.accountRepository = accountRepository;
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> getAllMembers() {
        var roles = new java.util.HashMap<UUID, com.rathinam.toastmasters.modules.account.entity.AccountRole>();
        accountRepository.findAll().forEach(a -> roles.put(a.getId(), a.getRole()));
        return memberRepository.findAll().stream()
            .map(memberMapper::toResponse)
            .peek(r -> r.setAccountRole(r.getAccountId() == null ? null : roles.get(r.getAccountId())))
            .collect(Collectors.toList());
    }

    @Transactional
    public MemberResponse createMember(CreateMemberRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (memberRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateEmailException(normalizedEmail);
        }

        MemberEntity entity = memberMapper.toEntity(request);
        MemberEntity savedEntity = memberRepository.save(entity);
        return memberMapper.toResponse(savedEntity);
    }

    @Transactional(readOnly = true)
    public MemberResponse getMemberById(UUID id) {
        MemberEntity entity = memberRepository.findById(id)
            .orElseThrow(() -> new MemberNotFoundException(id));
        MemberResponse response = memberMapper.toResponse(entity);
        if (entity.getAccountId() != null) {
            accountRepository.findById(entity.getAccountId()).ifPresent(a -> response.setAccountRole(a.getRole()));
        }
        return response;
    }

    @Transactional
    public MemberResponse updateMember(UUID id, UpdateMemberRequest request, boolean officer) {
        MemberEntity entity = memberRepository.findById(id)
            .orElseThrow(() -> new MemberNotFoundException(id));

        if (!officer) {
            // Members can not change what they are allowed to do or who they sign in as.
            request.setEmail(null);
            request.setStatus(null);
            request.setJoinDate(null);
        }

        String newEmail = null;
        if (request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
            newEmail = request.getEmail().trim().toLowerCase();
            boolean changed = !newEmail.equalsIgnoreCase(entity.getEmail());
            if (changed && (memberRepository.existsByEmailIgnoreCase(newEmail) || accountRepository.existsByEmail(newEmail))) {
                throw new DuplicateEmailException(newEmail);
            }
            if (!changed) {
                newEmail = null;
            }
        }

        memberMapper.updateEntityFromRequest(entity, request);
        MemberEntity updatedEntity = memberRepository.save(entity);

        // The email is also the sign-in name, so the account follows the member.
        if (newEmail != null && updatedEntity.getAccountId() != null) {
            String email = newEmail;
            accountRepository.findById(updatedEntity.getAccountId()).ifPresent(account -> {
                account.setEmail(email);
                accountRepository.save(account);
            });
        }
        return memberMapper.toResponse(updatedEntity);
    }
}
