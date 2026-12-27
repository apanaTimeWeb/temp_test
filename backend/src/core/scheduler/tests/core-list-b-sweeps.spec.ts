// RESPONSIBILITY: Unit tests for S15 expired seat auto-release and S17 overdue payment promise BROKEN background sweeps.
// FLOW: tsx --test -> core-list-b-sweeps.spec.ts -> scheduler sweep helpers

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runExpiredSeatAutoReleaseSweep } from '@/core/scheduler/core-expired-seat-release-sweep.helper.js';
import { runOverduePromiseBrokenSweep } from '@/core/scheduler/core-overdue-promise-sweep.helper.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const SEAT_ID = '44444444-4444-4444-8444-444444444444';
const PTP_ID = '55555555-5555-4555-8555-555555555555';

describe('Core scheduler List B sweeps', () => {
  it('runExpiredSeatAutoReleaseSweep releases expired seats past grace window, closes history, and emits registered outbox event', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.admin_members m')) {
          return [{ id: MEMBER_ID, library_id: LIB_ID, branch_id: BRANCH_ID, seat_id: SEAT_ID, business_date: '2026-12-27' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { transaction: async <T>(cb: (em: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;

    const released = await runExpiredSeatAutoReleaseSweep(ds, 3);
    assert.equal(released, 1);
    assert.ok(calls[0].sql.includes('NOT EXISTS') && calls[0].sql.includes('manager_payment_promises'));
    assert.equal(calls[0].params[0], 3);
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_members') && c.sql.includes('seat_id = NULL')));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_seats') && c.sql.includes("'FREE'")));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.manager_seat_allocation_history') && c.sql.includes("'RELEASED'")));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.manager_member_subscriptions') && c.sql.includes("'EXPIRED'::public.manager_member_subscriptions_status_enum")));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params[2] === LIB_ID));
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.ok(outbox.sql.includes("'ADMIN.SEATS_MATRIX.SEAT_VACATED'"));
  });

  it('runExpiredSeatAutoReleaseSweep returns 0 cleanly when no candidates exist', async () => {
    const ds = { transaction: async <T>(cb: (em: EntityManager) => Promise<T>) => cb({ query: async () => [] } as unknown as EntityManager) } as unknown as DataSource;
    assert.equal(await runExpiredSeatAutoReleaseSweep(ds, 3), 0);
  });

  it('runOverduePromiseBrokenSweep marks overdue PENDING promises BROKEN, recomputes trust score, and writes audit_logs without unregistered outbox events', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('UPDATE public.manager_payment_promises')) {
          return [{ id: PTP_ID, library_id: LIB_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, expected_date: '2026-12-20' }];
        }
        if (sql.includes('COUNT(*)::int AS total')) {
          return [{ total: 2, changed: 1, fulfilled: 1, broken: 1 }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { transaction: async <T>(cb: (em: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;

    const broken = await runOverduePromiseBrokenSweep(ds);
    assert.equal(broken, 1);
    assert.ok(calls[0].sql.includes("'BROKEN'::public.manager_payment_promises_status_enum"));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params[1] === PTP_ID));
    const trustUpsert = calls.find((c) => c.sql.includes('INSERT INTO public.manager_member_trust_scores'));
    assert.ok(trustUpsert);
    assert.equal(trustUpsert.params[3], 77); // 100 - 1*5 - 1*20 + 1*2
    assert.equal(trustUpsert.params[7], 'RELIABLE');
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events')), false);
  });
});
