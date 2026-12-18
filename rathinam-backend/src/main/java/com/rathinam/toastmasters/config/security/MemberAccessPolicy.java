package com.rathinam.toastmasters.config.security;

import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Used from @PreAuthorize expressions: {@code hasAnyRole('ADMIN','PRESIDENT','OFFICER') or @memberAccess.isSelf(#memberId, authentication)}.
 */
@Component("memberAccess")
public class MemberAccessPolicy {

    private final MemberRepository memberRepository;

    public MemberAccessPolicy(MemberRepository memberRepository) {
        this.memberRepository = memberRepository;
    }

    /** True when the signed-in account owns the member profile with this id. */
    public boolean isSelf(UUID memberId, Authentication authentication) {
        if (memberId == null || authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        String email = authentication.getName();
        return memberRepository.findById(memberId)
                .map(m -> m.getEmail() != null && m.getEmail().equalsIgnoreCase(email))
                .orElse(false);
    }

    public static boolean isOfficer(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_PRESIDENT")
                        || a.getAuthority().equals("ROLE_OFFICER"));
    }
}
