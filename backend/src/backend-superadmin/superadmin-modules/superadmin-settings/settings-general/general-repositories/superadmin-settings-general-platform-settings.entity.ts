// RESPONSIBILITY: Owner-local conditional metadata; not operational authority.
// FLOW: repositories -> SuperadminSettingsGeneralPlatformSettingsEntity -> table superadmin_settings_platform_settings

import { Entity, Column, Check, Unique } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Owner-local conditional metadata; not operational authority.
 * Maps persistence table `superadmin_settings_platform_settings`.
 */
@Entity("superadmin_settings_platform_settings")
@Unique("UQ_sa_settings_general_0",["scopeKey"])
@Check("CHK_sa_settings_general_scope_key","scope_key IN ('PLATFORM')")
@Check("CHK_sa_settings_general_platform_name","length(btrim(platform_name)) BETWEEN 1 AND 80")
@Check("CHK_sa_settings_general_support_email","length(support_email) BETWEEN 3 AND 254 AND support_email ~ '^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$'")
@Check("CHK_sa_settings_general_support_phone","support_phone IS NULL OR length(btrim(support_phone)) BETWEEN 1 AND 30")
@Check("CHK_sa_settings_general_currency","currency IN ('INR','USD','AED','EUR','GBP')")
@Check("CHK_sa_settings_general_timezone","timezone IN ('Asia/Kolkata','UTC','America/New_York','Europe/London','Asia/Dubai')")
@Check("CHK_sa_settings_general_default_language","default_language IN ('en','hi','fr','es','de','ar','nl')")
@Check("CHK_sa_settings_general_default_member_capacity","default_member_capacity BETWEEN 10 AND 50000")
@Check("CHK_sa_settings_general_opening_time","opening_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'")
@Check("CHK_sa_settings_general_closing_time","closing_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'")
@Check("CHK_sa_settings_general_slot_duration_minutes","slot_duration_minutes BETWEEN 30 AND 1440")
@Check("CHK_sa_settings_general_check_in_grace_minutes","check_in_grace_minutes BETWEEN 0 AND 120")
@Check("CHK_sa_settings_general_weekend_schedule","weekend_schedule IN ('REGULAR','HALF_DAY','CLOSED')")
@Check("CHK_sa_settings_general_revision","revision BETWEEN 0 AND 2147483647")
@Check("CHK_sa_settings_general_retention","deleted_at IS NULL")
export class SuperadminSettingsGeneralPlatformSettingsEntity extends BaseMasterEntity {
  @Column({"name":"scope_key","type":"text","comment":"Persisted scope key value for superadmin_settings_platform_settings records."}) declare scopeKey: string;
  @Column({"name":"platform_name","type":"text","comment":"Persisted platform name value for superadmin_settings_platform_settings records."}) declare platformName: string;
  @Column({"name":"support_email","type":"text","comment":"Persisted support email value for superadmin_settings_platform_settings records."}) declare supportEmail: string;
  @Column({"name":"support_phone","type":"text","nullable":true,"comment":"Persisted support phone value for superadmin_settings_platform_settings records."}) declare supportPhone: string | null;
  @Column({"name":"currency","type":"char","length":3,"comment":"Persisted currency value for superadmin_settings_platform_settings records."}) declare currency: string;
  @Column({"name":"timezone","type":"text","comment":"Persisted timezone value for superadmin_settings_platform_settings records."}) declare timezone: string;
  @Column({"name":"default_language","type":"text","comment":"Persisted default language value for superadmin_settings_platform_settings records."}) declare defaultLanguage: string;
  @Column({"name":"default_member_capacity","type":"integer","comment":"Persisted default member capacity value for superadmin_settings_platform_settings records."}) declare defaultMemberCapacity: number;
  @Column({"name":"opening_time","type":"text","comment":"Persisted opening time value for superadmin_settings_platform_settings records."}) declare openingTime: string;
  @Column({"name":"closing_time","type":"text","comment":"Persisted closing time value for superadmin_settings_platform_settings records."}) declare closingTime: string;
  @Column({"name":"slot_duration_minutes","type":"integer","comment":"Persisted slot duration minutes value for superadmin_settings_platform_settings records."}) declare slotDurationMinutes: number;
  @Column({"name":"check_in_grace_minutes","type":"integer","comment":"Persisted check in grace minutes value for superadmin_settings_platform_settings records."}) declare checkInGraceMinutes: number;
  @Column({"name":"auto_approve_members","type":"boolean","comment":"Persisted auto approve members value for superadmin_settings_platform_settings records."}) declare autoApproveMembers: boolean;
  @Column({"name":"weekend_schedule","type":"text","comment":"Persisted weekend schedule value for superadmin_settings_platform_settings records."}) declare weekendSchedule: string;
  @Column({"name":"platform_logo_url","type":"text","nullable":true,"comment":"Persisted platform logo url value for superadmin_settings_platform_settings records."}) declare platformLogoUrl: string | null;
  @Column({"name":"favicon_url","type":"text","nullable":true,"comment":"Persisted favicon url value for superadmin_settings_platform_settings records."}) declare faviconUrl: string | null;
  @Column({"name":"upload_restrictions","type":"jsonb","nullable":true,"comment":"Persisted upload restrictions value for superadmin_settings_platform_settings records."}) declare uploadRestrictions: Record<string, unknown> | null;
  @Column({"name":"maintenance_config","type":"jsonb","nullable":true,"comment":"Persisted maintenance config value for superadmin_settings_platform_settings records."}) declare maintenanceConfig: Record<string, unknown> | null;
  @Column({"name":"data_retention_config","type":"jsonb","nullable":true,"comment":"Persisted data retention config value for superadmin_settings_platform_settings records."}) declare dataRetentionConfig: Record<string, unknown> | null;
  @Column({"name":"subscription_grace_config","type":"jsonb","nullable":true,"comment":"Persisted subscription grace config value for superadmin_settings_platform_settings records."}) declare subscriptionGraceConfig: Record<string, unknown> | null;
  @Column({"name":"api_config","type":"jsonb","nullable":true,"comment":"Persisted api config value for superadmin_settings_platform_settings records."}) declare apiConfig: Record<string, unknown> | null;
  @Column({"name":"revision","type":"integer","comment":"Persisted revision value for superadmin_settings_platform_settings records."}) declare revision: number;
}
