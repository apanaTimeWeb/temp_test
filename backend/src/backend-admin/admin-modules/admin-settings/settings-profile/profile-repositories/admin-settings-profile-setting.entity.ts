// RESPONSIBILITY: TENANT_DB entity for admin library profile settings.
// FLOW: AdminSettingsProfileRepository -> AdminSettingsProfileSettingEntity -> PostgreSQL (admin_profile_settings).
import { Check, Column, Entity, Index, Unique } from 'typeorm';
import { BaseTenantEntity } from '../../../../../core/entities/base-tenant.entity.js';

/**
 * TENANT_DB schema for Admin library profile and localization preferences.
 */
@Entity('admin_profile_settings')
@Unique('UQ_adm_prof_set_gym_id', ['gymId'])
@Index('IDX_adm_prof_set_saas_plan', ['saasPlanId'])
@Check('CHK_adm_prof_set_tz', 'length(btrim(business_timezone)) >= 3')
export class AdminSettingsProfileSettingEntity extends BaseTenantEntity {
  @Column({ name: 'saas_plan_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.superadmin_saas_plans.id (Rule 39B).' })
  declare saasPlanId: string | null;

  @Column({ name: 'saas_subscription_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.superadmin_saas_subscriptions.id (Rule 39B).' })
  declare saasSubscriptionId: string | null;

  @Column({ name: 'platform_config_default_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.superadmin_settings_library_configuration_defaults.id (Rule 39B).' })
  declare platformConfigDefaultId: string | null;
  @Column({ name: 'library_name', type: 'varchar', length: 160, comment: 'Display name of the library tenant.' })
  declare libraryName: string;

  @Column({ name: 'contact_email', type: 'varchar', length: 255, comment: 'Primary admin contact email.' })
  declare contactEmail: string;

  @Column({ name: 'contact_phone', type: 'varchar', length: 32, comment: 'Primary admin contact phone.' })
  declare contactPhone: string;

  @Column({ name: 'business_timezone', type: 'varchar', length: 64, default: 'Asia/Kolkata', comment: 'IANA business timezone (Rule 71).' })
  declare businessTimezone: string;

  @Column({ name: 'currency_code', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currencyCode: string;

  @Column({ name: 'logo_url', type: 'varchar', length: 512, nullable: true, comment: 'Optimized library logo URL.' })
  declare logoUrl: string | null;

  @Column({ name: 'initials', type: 'varchar', length: 8, nullable: true, comment: 'Admin avatar initials.' })
  declare initials: string | null;

  @Column({ name: 'bio', type: 'text', nullable: true, comment: 'Admin/library bio summary.' })
  declare bio: string | null;

  @Column({ name: 'license_key', type: 'varchar', length: 64, nullable: true, comment: 'SuperAdmin SaaS license key.' })
  declare licenseKey: string | null;

  @Column({ name: 'saas_subscription_status', type: 'varchar', length: 32, default: 'Active', comment: 'Cached SaaS subscription status from SuperAdmin.' })
  declare saasSubscriptionStatus: string;

  @Column({ name: 'revision', type: 'integer', default: 0, comment: 'Optimistic lock revision.' })
  declare revision: number;
}
