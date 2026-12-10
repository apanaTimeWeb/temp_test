// RESPONSIBILITY: MASTER_DB schema, sole owner superadmin/libraries-onboarding-setup.
// FLOW: SuperadminLibrariesOnboardingSetupOnboardingStateMapper -> SuperadminLibrariesOnboardingSetupOnboardingStateEntity -> table superadmin_libraries_onboarding_setups

import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB schema, sole owner superadmin/libraries-onboarding-setup.
 * Maps persistence table `superadmin_libraries_onboarding_setups`.
 */
@Entity('superadmin_libraries_onboarding_setups')
@Check('CHK_superadmin_libraries_onboarding_setups_seats', "seat_count BETWEEN 1 AND 9999")
@Check('CHK_superadmin_libraries_onboarding_setups_prefix', "length(btrim(seat_prefix)) BETWEEN 1 AND 3")
@Check('CHK_superadmin_libraries_onboarding_setups_revision', "revision >= 0")
@Check('CHK_superadmin_libraries_onboarding_setups_name', "length(btrim(library_name)) BETWEEN 2 AND 120")
@Check('CHK_superadmin_libraries_onboarding_setups_address', "length(btrim(address)) BETWEEN 5 AND 300")
@Check('CHK_superadmin_libraries_onboarding_setups_city', "length(btrim(city)) BETWEEN 2 AND 120")
@Check('CHK_superadmin_libraries_onboarding_setups_shifts', "CASE WHEN jsonb_typeof(shift_draft) = 'array' THEN jsonb_array_length(shift_draft) BETWEEN 1 AND 100 ELSE false END")
@Check('CHK_superadmin_libraries_onboarding_setups_plans', "CASE WHEN jsonb_typeof(plan_draft) = 'array' THEN jsonb_array_length(plan_draft) BETWEEN 1 AND 100 ELSE false END")
@Check('CHK_superadmin_libraries_onboarding_setups_workflow', "workflow_view = 'overview'")
@Index('IDX_superadmin_libraries_onboarding_setups_library_id', ["libraryId"])
@Index('IDX_superadmin_libraries_onboarding_setups_created_by_id', ["createdById"])
@Index('IDX_sa_lib_onboarding_creator_active', ["createdById", "createdAt"], { where: "library_id IS NULL AND deleted_at IS NULL" })
export class SuperadminLibrariesOnboardingSetupOnboardingStateEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for superadmin_libraries_onboarding_setups records."})
  declare libraryId: string | null;

  @Column({"name":"created_by_id","type":"uuid","nullable":false,"comment":"Persisted created by id value for superadmin_libraries_onboarding_setups records."})
  declare createdById: string;

  @Column({"name":"library_name","type":"text","nullable":false,"comment":"Persisted library name value for superadmin_libraries_onboarding_setups records."})
  declare libraryName: string;

  @Column({"name":"address","type":"text","nullable":false,"comment":"Persisted address value for superadmin_libraries_onboarding_setups records."})
  declare address: string;

  @Column({"name":"city","type":"text","nullable":false,"comment":"Persisted city value for superadmin_libraries_onboarding_setups records."})
  declare city: string;

  @Column({"name":"gst","type":"text","nullable":true,"comment":"Persisted gst value for superadmin_libraries_onboarding_setups records."})
  declare gst: string | null;

  @Column({"name":"seat_count","type":"int","nullable":false,"comment":"Persisted seat count value for superadmin_libraries_onboarding_setups records."})
  declare seatCount: number;

  @Column({"name":"seat_prefix","type":"varchar","nullable":false,"length":3,"comment":"Persisted seat prefix value for superadmin_libraries_onboarding_setups records."})
  declare seatPrefix: string;

  @Column({"name":"shift_draft","type":"jsonb","nullable":false,"comment":"Persisted shift draft value for superadmin_libraries_onboarding_setups records."})
  declare shiftDraft: unknown;

  @Column({"name":"plan_draft","type":"jsonb","nullable":false,"comment":"Persisted plan draft value for superadmin_libraries_onboarding_setups records."})
  declare planDraft: unknown;

  @Column({"name":"workflow_view","type":"text","nullable":false,"comment":"Persisted workflow view value for superadmin_libraries_onboarding_setups records."})
  declare workflowView: string;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for superadmin_libraries_onboarding_setups records."})
  declare revision: number;

  @ManyToOne('CoreLibrariesEntity', { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_libraries_onboarding_setups_libraries_library_id"})
  declare libraryRelation: unknown;

  @ManyToOne('CoreUsersEntity', { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({"name":"created_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_libraries_onboarding_setups_users_created_by_id"})
  declare creatorRelation: unknown;
}
