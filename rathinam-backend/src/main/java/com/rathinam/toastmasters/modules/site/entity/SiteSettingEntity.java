package com.rathinam.toastmasters.modules.site.entity;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "site_settings")
public class SiteSettingEntity extends BaseEntity {
    @Id @Column(name = "setting_key", length = 80) private String key;
    @Column(name = "setting_value", columnDefinition = "TEXT") private String value;
    @Column(name = "verified", nullable = false) private boolean verified;

    public String getKey() { return key; }
    public void setKey(String v) { this.key = v; }
    public String getValue() { return value; }
    public void setValue(String v) { this.value = v; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean v) { this.verified = v; }
}
