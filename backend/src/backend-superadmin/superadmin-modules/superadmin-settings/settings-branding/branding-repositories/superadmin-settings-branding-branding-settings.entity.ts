// RESPONSIBILITY: Owner-local conditional metadata; not operational authority.
// FLOW: repositories -> SuperadminSettingsBrandingBrandingSettingsEntity -> table superadmin_settings_branding_settings

import { Entity, Column, Check } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Owner-local conditional metadata; not operational authority.
 * Maps persistence table `superadmin_settings_branding_settings`.
 */
@Entity("superadmin_settings_branding_settings")
@Check("CHK_sa_settings_branding_display_name","length(btrim(display_name)) BETWEEN 2 AND 80")
@Check("CHK_sa_settings_branding_tagline","tagline IS NULL OR length(btrim(tagline)) <= 120")
@Check("CHK_sa_settings_branding_primary_color","primary_color ~ '^#[0-9A-Fa-f]{6}$'")
@Check("CHK_sa_settings_branding_accent_color","accent_color IS NULL OR accent_color ~ '^#[0-9A-Fa-f]{6}$'")
@Check("CHK_sa_settings_branding_revision","revision BETWEEN 0 AND 2147483647")
@Check("CHK_sa_settings_branding_retention","deleted_at IS NULL")
export class SuperadminSettingsBrandingBrandingSettingsEntity extends BaseMasterEntity {
  @Column({"name":"display_name","type":"text","comment":"Persisted display name value for superadmin_settings_branding_settings records."}) declare displayName: string;
  @Column({"name":"tagline","type":"text","nullable":true,"comment":"Persisted tagline value for superadmin_settings_branding_settings records."}) declare tagline: string | null;
  @Column({"name":"primary_color","type":"text","comment":"Persisted primary color value for superadmin_settings_branding_settings records."}) declare primaryColor: string;
  @Column({"name":"accent_color","type":"varchar","length":7,"nullable":true,"comment":"Persisted accent color value for superadmin_settings_branding_settings records."}) declare accentColor: string | null;
  @Column({"name":"revision","type":"integer","comment":"Persisted revision value for superadmin_settings_branding_settings records."}) declare revision: number;
}
