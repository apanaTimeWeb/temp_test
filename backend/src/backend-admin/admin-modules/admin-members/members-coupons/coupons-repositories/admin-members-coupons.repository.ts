// RESPONSIBILITY: Thin repository facade delegating coupon SQL to read/write modules (Rule 7, Rule 75).
// FLOW: AdminMembersCouponsService -> AdminMembersCouponsRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  lockCouponForUpdate,
  queryCouponsKpis,
  queryCouponsList,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons-read.repository.js';
import {
  insertCouponAuditLog,
  insertCouponOutboxEvent,
  insertCouponRecord,
  softDeleteCouponRecord,
  updateCouponRecord,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersCouponDomain,
  AdminMembersCouponsKpisDomain,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import type {
  CouponAuditLogInput,
  CouponCreateInput,
  CouponListFilter,
  CouponOutboxEventInput,
  CouponSqlRow,
  CouponUpdatePatch,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-types/admin-members-coupons.types.js';

@Injectable()
export class AdminMembersCouponsRepository {
  /** Lists tenant-scoped coupons with escaped search and deterministic sorting. */
  listByLibraryId(manager: EntityManager, filter: CouponListFilter): Promise<{ items: AdminMembersCouponDomain[]; total: number }> {
    return queryCouponsList(manager, filter);
  }
  /** Returns tenant-scoped coupon KPI counts evaluated against tenant timezone expiry date. */
  getKpis(manager: EntityManager, libraryId: string, branchId?: string, branchApplicability?: string): Promise<AdminMembersCouponsKpisDomain> {
    return queryCouponsKpis(manager, libraryId, branchId, branchApplicability);
  }
  /** Locks an active coupon row with FOR UPDATE inside a transaction. */
  findForUpdate(manager: EntityManager, libraryId: string, couponId: string): Promise<CouponSqlRow | null> {
    return lockCouponForUpdate(manager, libraryId, couponId);
  }
  /** Inserts a new ACTIVE coupon record. */
  createCoupon(manager: EntityManager, input: CouponCreateInput): Promise<AdminMembersCouponDomain> {
    return insertCouponRecord(manager, input);
  }
  /** Updates coupon status, usage limit, or expiry date. */
  updateCoupon(manager: EntityManager, libraryId: string, couponId: string, patch: CouponUpdatePatch): Promise<AdminMembersCouponDomain | null> {
    return updateCouponRecord(manager, libraryId, couponId, patch);
  }
  /** Soft-deletes a coupon scoped to libraryId. */
  softDeleteCoupon(manager: EntityManager, libraryId: string, couponId: string): Promise<boolean> {
    return softDeleteCouponRecord(manager, libraryId, couponId);
  }
  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  writeAuditLog(manager: EntityManager, input: CouponAuditLogInput): Promise<void> {
    return insertCouponAuditLog(manager, input);
  }
  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  writeOutboxEvent(manager: EntityManager, input: CouponOutboxEventInput): Promise<void> {
    return insertCouponOutboxEvent(manager, input);
  }
}
