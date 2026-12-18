package com.rathinam.toastmasters.modules.account.repository;

import com.rathinam.toastmasters.modules.account.entity.AccountEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.rathinam.toastmasters.modules.account.entity.AccountRole;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface AccountRepository extends JpaRepository<AccountEntity, UUID> {
    Optional<AccountEntity> findByEmail(String email);
    boolean existsByEmail(String email);

    @org.springframework.data.jpa.repository.Query("select count(a) from AccountEntity a where a.role = :role and a.isEnabled = true")
    long countEnabledByRole(@org.springframework.data.repository.query.Param("role") AccountRole role);

    boolean existsByRole(AccountRole role);
}
