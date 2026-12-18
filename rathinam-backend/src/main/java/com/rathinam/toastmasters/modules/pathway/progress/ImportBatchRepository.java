package com.rathinam.toastmasters.modules.pathway.progress;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ImportBatchRepository extends JpaRepository<ImportBatchEntity, UUID> {
    List<ImportBatchEntity> findTop20ByOrderByCreatedAtDesc();
}
