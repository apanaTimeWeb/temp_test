// RESPONSIBILITY: Transactional SQL repository for group admissions (manager_admission_groups + linked admin_members, seats, subscriptions, payments).
// FLOW: ManagerMembersGroupAdmissionRepository | ManagerMembersGroupAdmissionRepositoryMid -> ManagerMembersGroupAdmissionRepositoryBase -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type { CreateManagerGroupAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';

interface GroupRow {
  id: string;
  branch_id: string;
  group_name: string;
  organization_name: string | null;
  coordinator_name: string;
  coordinator_phone: string;
  plan_id: string;
  member_count: number;
  discount_minor: string;
  total_fee_minor: string;
  currency: string;
  status: string;
  created_at?: string;
  shift_name?: string | null;
}

/**
 * [Scope: TENANT_DB] manager-members-group-admission-base.repository implementation.
 */
export abstract class ManagerMembersGroupAdmissionRepositoryBase {
  protected mapGroup(row: GroupRow, members?: ManagerGroupAdmissionMemberSummary[]): ManagerGroupAdmissionDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      groupName: row.group_name,
      organizationName: row.organization_name,
      coordinatorName: row.coordinator_name,
      coordinatorPhone: row.coordinator_phone,
      planId: row.plan_id,
      memberCount: row.member_count,
      discountMinor: Number(row.discount_minor),
      totalFeeMinor: Number(row.total_fee_minor),
      currency: row.currency,
      status: row.status,
      ...(row.shift_name ? { shiftName: row.shift_name } : {}),
      ...(row.created_at ? { createdAt: row.created_at } : {}),
      ...(members ? { members } : {}),
    };
  }
}
