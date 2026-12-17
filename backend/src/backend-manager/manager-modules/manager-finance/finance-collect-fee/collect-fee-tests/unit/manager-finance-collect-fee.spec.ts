// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-finance-collect-fee (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCECOLLECTFEE_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/fixtures/manager-finance-collect-fee-8states.fixture.js';
import { createManagerFinanceCollectFeeHarness } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/harness/manager-finance-collect-fee.harness.js';
import { mapManagerFinanceCollectFeeListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee-rag.mapper.js';
import {
  ManagerFinanceCollectFeeDatabaseUnavailableException,
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { ManagerFinanceCollectFeeRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee.repository.js';
import type { EntityManager } from 'typeorm';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerFinanceCollectFee unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCECOLLECTFEE_8_STATES).length, 8);
    assert.equal(MANAGERFINANCECOLLECTFEE_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceCollectFeeHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceCollectFeeListToRag(MANAGERFINANCECOLLECTFEE_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-collect-fee');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerFinanceCollectFeeValidationException('Invalid libraryId');
    const dbErr = new ManagerFinanceCollectFeeDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant join, FOR UPDATE, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-services/manager-finance-collect-fee.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-repositories/manager-finance-collect-fee.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-controllers/manager-finance-collect-fee-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'collect-fee-controllers/manager-finance-collect-fee-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /p\.library_id\s*=\s*m\.library_id/);
    assert.match(repoSrc, /FOR UPDATE/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrlSrc, /ParseUUIDPipe/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
  });

  it('validates FLAT/PERCENT coupons, enforces branch/expiry/usage checks, and increments used_count in collectFee', async () => {
    const repo = new ManagerFinanceCollectFeeRepository();
    const libId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const memberId = '33333333-3333-4333-8333-333333333333';
    const couponId = '44444444-4444-4444-8444-444444444444';

    const flatManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_members')) return [{ branch_id: branchId }];
        if (sql.includes('FROM public.branches')) return [{ name: 'MAIN BRANCH PAAN' }];
        if (sql.includes('FROM public.admin_coupons')) {
          return [{
            id: couponId,
            code: 'DIS-100',
            discount_type: 'FLAT',
            discount_value: 100,
            currency: 'INR',
            used_count: 0,
            max_uses: 10,
            valid_until: '2026-12-24',
            branch_applicability: 'MAIN BRANCH PAAN',
            status: 'ACTIVE',
            is_expired: false,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    const flatRes = await repo.validateCoupon(flatManager, libId, { code: 'dis-100', memberId, amountMinor: 120000 });
    assert.equal(flatRes.couponId, couponId);
    assert.equal(flatRes.code, 'DIS-100');
    assert.equal(flatRes.discountMinor, 10000);

    const wrongBranchManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ name: 'SOUTH BRANCH' }];
        if (sql.includes('FROM public.admin_coupons')) {
          return [{
            id: couponId,
            code: 'DIS-100',
            discount_type: 'FLAT',
            discount_value: 100,
            currency: 'INR',
            used_count: 0,
            max_uses: 10,
            valid_until: '2026-12-24',
            branch_applicability: 'MAIN BRANCH PAAN',
            status: 'ACTIVE',
            is_expired: false,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    await assert.rejects(
      () => repo.validateCoupon(wrongBranchManager, libId, { code: 'DIS-100', branchId, amountMinor: 120000 }),
      ManagerFinanceCollectFeeValidationException,
    );

    const exhaustedManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ name: 'MAIN BRANCH PAAN' }];
        if (sql.includes('FROM public.admin_coupons')) {
          return [{
            id: couponId,
            code: 'DIS-100',
            discount_type: 'PERCENT',
            discount_value: 10,
            currency: 'INR',
            used_count: 10,
            max_uses: 10,
            valid_until: '2026-12-24',
            branch_applicability: 'All Branches',
            status: 'ACTIVE',
            is_expired: false,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    await assert.rejects(
      () => repo.validateCoupon(exhaustedManager, libId, { code: 'DIS-100', branchId, amountMinor: 120000 }),
      ManagerFinanceCollectFeeValidationException,
    );

    const missingManager = {
      query: async () => [],
    } as unknown as EntityManager;
    await assert.rejects(
      () => repo.validateCoupon(missingManager, libId, { code: 'NOPE' }),
      ManagerFinanceCollectFeeNotFoundException,
    );

    const executedSql: string[] = [];
    const txManager = {
      query: async (sql: string) => {
        executedSql.push(sql);
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{
            id: memberId,
            member_code: 'SM-1001',
            name: 'Aarav',
            branch_id: branchId,
            currency: 'INR',
            due_fee_minor: 120000,
            total_paid_minor: 0,
            expiry_date: '2026-12-31',
          }];
        }
        if (sql.includes('FROM public.branches')) return [{ name: 'MAIN BRANCH PAAN' }];
        if (sql.includes('FROM public.admin_coupons')) {
          return [{
            id: couponId,
            code: 'DIS-100',
            discount_type: 'FLAT',
            discount_value: 100,
            currency: 'INR',
            used_count: 1,
            max_uses: 10,
            valid_until: '2026-12-24',
            branch_applicability: 'MAIN BRANCH PAAN',
            status: 'ACTIVE',
            is_expired: false,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    const receipt = await repo.collectFee(txManager, libId, {
      memberId,
      amountMinor: 110000,
      mode: 'UPI',
      couponCode: 'DIS-100',
    });
    assert.equal(receipt.amountMinor, 110000);
    assert.equal(receipt.discountMinor, 10000);
    assert.equal(receipt.couponCode, 'DIS-100');
    assert.equal(executedSql.some((s) => s.includes('UPDATE public.admin_coupons') && s.includes('used_count = used_count + 1')), true);
  });
});
