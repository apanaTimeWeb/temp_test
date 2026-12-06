// RESPONSIBILITY: Owner-local conditional metadata; not operational authority.
import { Entity, Column, Check } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';
@Entity("superadmin_settings_library_configuration_defaults")
@Check("CHK_sa_settings_lib_app_name","length(btrim(app_name)) BETWEEN 2 AND 80")
@Check("CHK_sa_settings_lib_primary_color","primary_color ~ '^#[0-9A-Fa-f]{6}$'")
@Check("CHK_sa_settings_lib_secondary_color","secondary_color ~ '^#[0-9A-Fa-f]{6}$'")
@Check("CHK_sa_settings_lib_grace_period_days","grace_period_days BETWEEN 0 AND 365")
@Check("CHK_sa_settings_lib_penalty_minor_per_day","penalty_minor_per_day IS NULL")
@Check("CHK_sa_settings_lib_currency","currency IN ('INR','USD','AED','EUR','GBP')")
@Check("CHK_sa_settings_lib_days_before","days_before BETWEEN 0 AND 365")
@Check("CHK_sa_settings_lib_upi_identifier_ref","upi_identifier_ref IS NULL")
@Check("CHK_sa_settings_lib_library_name","length(btrim(library_name)) BETWEEN 2 AND 120")
@Check("CHK_sa_settings_lib_library_timezone","library_timezone IN ('Asia/Kolkata','UTC','America/New_York','Europe/London','Asia/Dubai')")
@Check("CHK_sa_settings_lib_revision","revision BETWEEN 0 AND 2147483647")
@Check("CHK_sa_settings_lib_retention","deleted_at IS NULL")
export class SuperadminSettingsLibraryConfigurationLibraryConfigurationDefaultEntity extends BaseMasterEntity {
  @Column({"name":"app_name","type":"text"}) declare appName: string;
  @Column({"name":"primary_color","type":"text"}) declare primaryColor: string;
  @Column({"name":"secondary_color","type":"text"}) declare secondaryColor: string;
  @Column({"name":"grace_period_days","type":"integer"}) declare gracePeriodDays: number;
  @Column({"name":"penalty_minor_per_day","type":"bigint","nullable":true}) declare penaltyMinorPerDay: string | null;
  @Column({"name":"currency","type":"char","length":3}) declare currency: string;
  @Column({"name":"enable_late_fees","type":"boolean"}) declare enableLateFees: boolean;
  @Column({"name":"days_before","type":"integer"}) declare daysBefore: number;
  @Column({"name":"enable_auto_suspend","type":"boolean"}) declare enableAutoSuspend: boolean;
  @Column({"name":"enable_auto_restore","type":"boolean"}) declare enableAutoRestore: boolean;
  @Column({"name":"upi_identifier_ref","type":"text","nullable":true,"select":false}) declare upiIdentifierRef: string | null;
  @Column({"name":"accept_cash","type":"boolean"}) declare acceptCash: boolean;
  @Column({"name":"accept_upi","type":"boolean"}) declare acceptUpi: boolean;
  @Column({"name":"accept_card","type":"boolean"}) declare acceptCard: boolean;
  @Column({"name":"accept_bank","type":"boolean"}) declare acceptBank: boolean;
  @Column({"name":"library_name","type":"text"}) declare libraryName: string;
  @Column({"name":"library_timezone","type":"text"}) declare libraryTimezone: string;
  @Column({"name":"revision","type":"integer"}) declare revision: number;
}
