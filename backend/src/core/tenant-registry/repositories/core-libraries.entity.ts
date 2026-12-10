// RESPONSIBILITY: MASTER_DB persistence schema for libraries; owned exclusively by platform tenant-registry.
import { Entity, Column, Unique, Check, Index, OneToMany } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for libraries; owned exclusively by platform tenant-registry.
 * Maps persistence table `libraries`.
 */
@Entity("libraries")
@Unique("UQ_libraries_code", ["code"])
@Check("CHK_libraries_rule_1", "revision>=0")
@Check("CHK_libraries_rule_2", "status IN ('DRAFT','ACTIVE','TRIAL','MAINTENANCE','SUSPENDED')")
@Check("CHK_libraries_rule_3", "status = 'DRAFT' OR (timezone IS NOT NULL AND length(btrim(timezone)) > 0)")
@Check("CHK_libraries_rule_4", "length(btrim(code)) > 0")
@Check("CHK_libraries_rule_5", "length(btrim(name)) > 0")
@Check("CHK_libraries_rule_6", "length(btrim(city)) > 0")
@Index("IDX_libraries_status", ["status"])
@Index("IDX_libraries_created_at", ["createdAt"])
@Index("IDX_libraries_active_status_created", ["status", "createdAt"], { where: "deleted_at IS NULL" })
@Index("IDX_libraries_city_active", ["city"], { where: "deleted_at IS NULL" })
@Check("CHK_libraries_manager_modules", "manager_modules IS NULL OR jsonb_typeof(manager_modules) = 'object'")
export class CoreLibrariesEntity extends BaseMasterEntity {
  @Column({"name":"code","type":"text","nullable":false,"comment":"Persisted code value for libraries records."})
  declare code: string;

  @Column({"name":"name","type":"text","nullable":false,"comment":"Persisted name value for libraries records."})
  declare name: string;

  @Column({"name":"city","type":"text","nullable":false,"comment":"Persisted city value for libraries records."})
  declare city: string;

  @Column({"name":"state","type":"text","nullable":true,"comment":"Persisted state value for libraries records."})
  declare state: string | null;

  @Column({"name":"address","type":"text","nullable":true,"comment":"Persisted address value for libraries records."})
  declare address: string | null;

  @Column({"name":"postal_code","type":"text","nullable":true,"comment":"Persisted postal code value for libraries records."})
  declare postalCode: string | null;

  @Column({"name":"country_code","type":"text","nullable":true,"comment":"Persisted country code value for libraries records."})
  declare countryCode: string | null;

  @Column({"name":"legal_business_name","type":"text","nullable":true,"comment":"Persisted legal business name value for libraries records."})
  declare legalBusinessName: string | null;

  @Column({"name":"owner_name","type":"text","nullable":true,"comment":"Persisted owner name value for libraries records."})
  declare ownerName: string | null;

  @Column({"name":"contact_email","type":"text","nullable":true,"comment":"Persisted contact email value for libraries records."})
  declare contactEmail: string | null;

  @Column({"name":"contact_phone","type":"text","nullable":true,"comment":"Persisted contact phone value for libraries records."})
  declare contactPhone: string | null;

  @Column({"name":"tax_registration_number","type":"text","nullable":true,"comment":"Persisted tax registration number value for libraries records."})
  declare taxRegistrationNumber: string | null;

  @Column({"name":"timezone","type":"text","nullable":true,"comment":"Persisted timezone value for libraries records."})
  declare timezone: string | null;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for libraries records."})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for libraries records."})
  declare revision: number;

  @Column({"name":"website_url","type":"text","nullable":true,"comment":"Persisted website url value for libraries records."})
  declare websiteUrl: string | null;

  @Column({"name":"logo_url","type":"text","nullable":true,"comment":"Persisted logo URL value for libraries records."})
  declare logoUrl: string | null;

  @Column({"name":"admin_panel_enabled","type":"boolean","nullable":false,"default":true,"comment":"Persisted admin panel enabled flag for multi-branch vs manager desk mode on libraries records."})
  declare adminPanelEnabled: boolean;

  @Column({"name":"manager_modules","type":"jsonb","nullable":true,"comment":"Persisted delegated manager module permission map for libraries records."})
  declare managerModules: Record<string, boolean> | null;

  @OneToMany("CoreTenantDatabaseRegistriesEntity", "libraryIdRelation")
  declare databaseRegistries: unknown[];

  @OneToMany("CoreTenantProvisioningAttemptsEntity", "libraryIdRelation")
  declare provisioningAttempts: unknown[];
}
