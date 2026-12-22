package com.rathinam.toastmasters.modules.site.repository;

import com.rathinam.toastmasters.modules.site.entity.SiteSettingEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SiteSettingRepository extends JpaRepository<SiteSettingEntity, String> {
    List<SiteSettingEntity> findByVerifiedTrue();
}
