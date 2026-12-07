// RESPONSIBILITY: TENANT_DB entity for fixed library assets & AMC tracking.
// FLOW: AdminAssetsRegisterRepository -> AdminAssetsRegisterAssetEntity -> PostgreSQL (admin_assets).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

export enum AdminAssetStatus {
  ACTIVE = 'ACTIVE',
  OPERATIONAL = 'OPERATIONAL',
  UNDER_REPAIR = 'UNDER_REPAIR',
  MAINTENANCE_REQUIRED = 'MAINTENANCE_REQUIRED',
  RETIRED = 'RETIRED',
  DISPOSED = 'DISPOSED',
}

export enum AdminAssetAmcStatus {
  ACTIVE = 'ACTIVE',
  ACTIVE_AMC = 'ACTIVE_AMC',
  UNDER_WARRANTY = 'UNDER_WARRANTY',
  EXPIRED = 'EXPIRED',
  EXPIRED_NO_AMC = 'EXPIRED_NO_AMC',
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
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_assets_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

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

  @Column({ name: 'vendor_contact', type: 'varchar', length: 64, nullable: true, comment: 'Vendor contact phone/support number.' })
  declare vendorContact: string | null;

  @Column({ name: 'warranty_expiry_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD warranty expiry.' })
  declare warrantyExpiryDate: string | null;

  @Column({ name: 'amc_status', type: 'enum', enum: AdminAssetAmcStatus, default: AdminAssetAmcStatus.NONE, comment: 'AMC coverage status.' })
  declare amcStatus: AdminAssetAmcStatus;

  @Column({ name: 'amc_vendor_name', type: 'varchar', length: 120, nullable: true, comment: 'AMC provider vendor name.' })
  declare amcVendorName: string | null;

  @Column({ name: 'amc_vendor_contact', type: 'varchar', length: 64, nullable: true, comment: 'AMC provider contact.' })
  declare amcVendorContact: string | null;

  @Column({ name: 'amc_expiry_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD AMC expiry date (Rule 71).' })
  declare amcExpiryDate: string | null;

  @Column({ name: 'last_service_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD last maintenance date (Rule 71).' })
  declare lastServiceDate: string | null;

  @Column({ name: 'next_scheduled_service_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD next scheduled service date (Rule 71).' })
  declare nextScheduledServiceDate: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminAssetStatus, default: AdminAssetStatus.ACTIVE, comment: 'Operational status.' })
  declare status: AdminAssetStatus;

  @Column({ name: 'serial_number', type: 'varchar', length: 120, nullable: true, comment: 'Manufacturer serial number.' })
  declare serialNumber: string | null;

  @Column({ name: 'notes', type: 'text', nullable: true, comment: 'Maintenance and warranty notes.' })
  declare notes: string | null;
}
