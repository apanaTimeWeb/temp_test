// RESPONSIBILITY: TENANT_DB entity for fixed library assets & AMC tracking.
// FLOW: AdminAssetsRegisterRepository -> AdminAssetsRegisterAssetEntity -> PostgreSQL (admin_assets).
import { Check, Column, Entity, Index, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';

export enum AdminAssetStatus {
  ACTIVE = 'ACTIVE',
  UNDER_REPAIR = 'UNDER_REPAIR',
  RETIRED = 'RETIRED',
}

export enum AdminAssetAmcStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  NONE = 'NONE',
}

/**
 * TENANT_DB schema for physical equipment & CapEx asset register.
 */
@Entity('admin_assets')
@Unique('UQ_adm_assets_gym_code', ['gymId', 'assetCode'])
@Index('IDX_adm_assets_gym_branch_status', ['gymId', 'branchId', 'status'])
@Check('CHK_adm_assets_cost_nonneg', 'purchase_cost_minor >= 0 AND current_book_value_minor >= 0')
export class AdminAssetsRegisterAssetEntity extends BaseBranchScopedEntity {
  @Column({ name: 'asset_code', type: 'varchar', length: 40, comment: 'Unique asset code.' })
  declare assetCode: string;

  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Asset display name.' })
  declare name: string;

  @Column({ name: 'category', type: 'varchar', length: 64, comment: 'Asset category (AC, Biometric, CCTV, Furniture, IT).' })
  declare category: string;

  @Column({ name: 'location_within_branch', type: 'varchar', length: 120, comment: 'Floor / room placement.' })
  declare locationWithinBranch: string;

  @Column({ name: 'purchase_date', type: 'date', comment: 'YYYY-MM-DD purchase date.' })
  declare purchaseDate: string;

  @Column({ name: 'purchase_cost_minor', type: 'bigint', comment: 'Purchase cost in minor units (Rule 109).' })
  declare purchaseCostMinor: string;

  @Column({ name: 'current_book_value_minor', type: 'bigint', comment: 'Current depreciated value in minor units.' })
  declare currentBookValueMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'vendor_name', type: 'varchar', length: 120, comment: 'Vendor name.' })
  declare vendorName: string;

  @Column({ name: 'warranty_expiry_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD warranty expiry.' })
  declare warrantyExpiryDate: string | null;

  @Column({ name: 'amc_status', type: 'enum', enum: AdminAssetAmcStatus, default: AdminAssetAmcStatus.NONE, comment: 'AMC coverage status.' })
  declare amcStatus: AdminAssetAmcStatus;

  @Column({ name: 'status', type: 'enum', enum: AdminAssetStatus, default: AdminAssetStatus.ACTIVE, comment: 'Operational status.' })
  declare status: AdminAssetStatus;
}
