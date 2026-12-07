// RESPONSIBILITY: Owner-local conditional metadata; not operational authority.
import { Entity, Column, Check } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';
@Entity("superadmin_settings_branding_settings")
@Check("CHK_sa_settings_branding_display_name","length(btrim(display_name)) BETWEEN 2 AND 80")
@Check("CHK_sa_settings_branding_primary_color","primary_color ~ '^#[0-9A-Fa-f]{6}$'")
@Check("CHK_sa_settings_branding_revision","revision BETWEEN 0 AND 2147483647")
@Check("CHK_sa_settings_branding_retention","deleted_at IS NULL")
export class SuperadminSettingsBrandingBrandingSettingsEntity extends BaseMasterEntity {
  @Column({"name":"display_name","type":"text"}) declare displayName: string;
  @Column({"name":"tagline","type":"text","nullable":true}) declare tagline: string | null;
  @Column({"name":"primary_color","type":"text"}) declare primaryColor: string;
  @Column({"name":"accent_color","type":"varchar","length":7,"nullable":true}) declare accentColor: string | null;
  @Column({"name":"revision","type":"integer"}) declare revision: number;
}
