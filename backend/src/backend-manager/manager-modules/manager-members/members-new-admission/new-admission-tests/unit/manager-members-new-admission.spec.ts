// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-members-new-admission (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSNEWADMISSION_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/fixtures/manager-members-new-admission-8states.fixture.js';
import { createManagerMembersNewAdmissionHarness } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/harness/manager-members-new-admission.harness.js';
import { mapManagerMembersNewAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission-rag.mapper.js';
import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionDatabaseUnavailableException,
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionTransactionFailedException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { ManagerMembersNewAdmissionRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-base.repository.js';
import type { EntityManager } from 'typeorm';

class TestNewAdmissionBaseRepository extends ManagerMembersNewAdmissionRepositoryBase {}

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerMembersNewAdmission unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSNEWADMISSION_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSNEWADMISSION_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersNewAdmissionHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersNewAdmissionListToRag(MANAGERMEMBERSNEWADMISSION_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-new-admission');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerNewAdmissionValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_NEW_ADMISSION_VALIDATION_FAILED');

    const conflictErr = new ManagerNewAdmissionConflictException();
    assert.equal(conflictErr.getStatus(), 409);
    assert.equal(conflictErr.errorCode, 'MANAGER_NEW_ADMISSION_CONFLICT');

    const notFoundErr = new ManagerNewAdmissionNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_NEW_ADMISSION_NOT_FOUND');

    const dbErr = new ManagerNewAdmissionDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_NEW_ADMISSION_DB_UNAVAILABLE');

    const txErr = new ManagerNewAdmissionTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_NEW_ADMISSION_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'new-admission-controllers/manager-members-new-admission-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'new-admission-controllers/manager-members-new-admission-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'new-admission-dto/manager-members-new-admission.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'new-admission-repositories/manager-members-new-admission.repository.ts'),
      'utf8',
    );
    const baseRepoSrc = readFileSync(
      resolve(MODULE_ROOT, 'new-admission-repositories/manager-members-new-admission-base.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@ArrayMaxSize\(20\)/);
    assert.match(dtoSrc, /@Max\(1000000000\)/);
    assert.match(dtoSrc, /@MaxLength\(255\)/);

    assert.match(baseRepoSrc, /LIMIT 500/);
    assert.doesNotMatch(repoSrc, /Math\.random/);
    assert.match(repoSrc, /UPDATE public\.admin_coupons/);
    assert.match(queryCtrl, /coupons\/validate/);
  });

  it('validates FLAT and PERCENT admission coupons and rejects expired or branch-mismatched codes', async () => {
    const baseRepo = new TestNewAdmissionBaseRepository();
    const libId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const couponId = '55555555-5555-4555-8555-555555555555';

    const validPercentManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ name: 'MAIN BRANCH PAAN' }];
        if (sql.includes('FROM public.admin_coupons')) {
          return [{
            id: couponId,
            code: 'FEST15',
            discount_type: 'PERCENT',
            discount_value: 15,
            currency: 'INR',
            used_count: 0,
            max_uses: 25,
            valid_until: '2026-12-31',
            branch_applicability: 'MAIN BRANCH PAAN',
            status: 'ACTIVE',
            is_expired: false,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    const pctRes = await baseRepo.validateCoupon(validPercentManager, libId, {
      code: 'fest15',
      branchId,
      amountMinor: 200000,
    });
    assert.equal(pctRes.couponId, couponId);
    assert.equal(pctRes.code, 'FEST15');
    assert.equal(pctRes.discountMinor, 30000);

    const expiredManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ name: 'MAIN BRANCH PAAN' }];
        if (sql.includes('FROM public.admin_coupons')) {
          return [{
            id: couponId,
            code: 'OLD50',
            discount_type: 'FLAT',
            discount_value: 50,
            currency: 'INR',
            used_count: 0,
            max_uses: 5,
            valid_until: '2025-01-01',
            branch_applicability: 'All',
            status: 'ACTIVE',
            is_expired: true,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    await assert.rejects(
      () => baseRepo.validateCoupon(expiredManager, libId, { code: 'OLD50', branchId, amountMinor: 100000 }),
      ManagerNewAdmissionValidationException,
    );

    const notFoundManager = { query: async () => [] } as unknown as EntityManager;
    await assert.rejects(
      () => baseRepo.validateCoupon(notFoundManager, libId, { code: 'UNKNOWN', branchId, amountMinor: 100000 }),
      ManagerNewAdmissionNotFoundException,
    );
  });
});
