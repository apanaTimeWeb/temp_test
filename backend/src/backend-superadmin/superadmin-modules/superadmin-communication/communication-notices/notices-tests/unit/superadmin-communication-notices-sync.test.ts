// RESPONSIBILITY: Behavioral unit tests for Platform Notices IST status, target_roles/priority sync, Bell notification lifecycle, author lookup, and migration 080 guards.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  mapNoticePriorityToBellPriority,
  resolveNoticeBellActionLink,
  resolveNoticeBusinessDate,
  resolveNoticeStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-record.schema.js';
import { SuperadminCommunicationNoticesSyncRolesPriorityAndDropUnused1796600000080 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796600000080-SuperadminCommunicationNotices-SyncRolesPriorityAndDropUnused.js';
import {
  softDeleteSyncedAdminNoticesAsync,
  syncNoticeToAdminNoticesAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-sync.helper.js';
import type { CommunicationNoticeRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

const NOTICE_ID = '11111111-1111-4111-8111-111111111111';
const LIB_ID = '22222222-2222-4222-8222-222222222222';
const BRANCH_ID = '33333333-3333-4333-8333-333333333333';

function makeNotice(overrides: Partial<CommunicationNoticeRecord> = {}): CommunicationNoticeRecord {
  return {
    id: NOTICE_ID,
    title: 'Urgent Maintenance Window',
    message: 'Servers restart tonight at 11 PM IST.',
    validTill: '2027-01-31',
    priority: 'URGENT',
    category: 'Maintenance',
    targetLibrariesCount: 1,
    audienceScope: 'SPECIFIC_LIBRARIES',
    targetLibraryIds: [LIB_ID],
    targetRoles: ['ADMIN'],
    deliveryChannels: ['IN_APP'],
    status: 'ACTIVE',
    postedBy: '44444444-4444-4444-8444-444444444444',
    postedByName: 'Platform Owner',
    createdAt: '2026-12-24T08:00:00.000Z',
    ...overrides,
  };
}

test('resolves IST business date cleanly around midnight UTC vs IST and maps priority/action links safely', () => {
  // 2026-12-23T20:00:00Z is already 2026-12-24 01:30 IST.
  const utcEvening = new Date('2026-12-23T20:00:00.000Z');
  assert.equal(resolveNoticeBusinessDate('Asia/Kolkata', utcEvening), '2026-12-24');
  assert.equal(resolveNoticeBusinessDate('UTC', utcEvening), '2026-12-23');
  assert.equal(resolveNoticeStatus('2099-01-01'), 'ACTIVE');
  assert.equal(resolveNoticeStatus('2020-01-01'), 'EXPIRED');

  assert.equal(mapNoticePriorityToBellPriority('STANDARD'), 'MEDIUM');
  assert.equal(mapNoticePriorityToBellPriority('URGENT'), 'HIGH');
  assert.equal(mapNoticePriorityToBellPriority('EMERGENCY'), 'URGENT');

  assert.equal(resolveNoticeBellActionLink(['ADMIN']), '/admin/admin_communication/communication_notices');
  assert.equal(resolveNoticeBellActionLink(['MANAGER']), '/manager/manager_settings/settings_help_support');
  assert.equal(resolveNoticeBellActionLink(['ADMIN', 'MANAGER']), null);
});

test('syncNoticeToAdminNoticesAsync propagates target_roles, priority, and Notification Bell alerts on insert and broadcast', async () => {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const executor = {
    query: async (sql: string, params?: unknown[]) => {
      calls.push({ sql, params });
      if (sql.includes('FROM public.branches b')) {
        return [{ id: BRANCH_ID, library_id: LIB_ID }];
      }
      if (sql.includes('FROM public.admin_notices') && sql.includes('LIMIT 1')) {
        return [];
      }
      if (sql.includes('FROM public.admin_notifications') && sql.includes('LIMIT 1')) {
        return [{ id: '55555555-5555-4555-8555-555555555555' }];
      }
      return [];
    },
  };

  const res = await syncNoticeToAdminNoticesAsync(executor, makeNotice(), { markUnreadBell: true });
  assert.equal(res.inAppBellSynced, true);

  const branchLookup = calls.find((c) => c.sql.includes('FROM public.branches b'));
  assert.ok(branchLookup);
  assert.match(branchLookup.sql, /AT TIME ZONE COALESCE\(NULLIF\(BTRIM\(l\.timezone\)/);

  const noticeInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_notices'));
  assert.ok(noticeInsert);
  assert.equal(noticeInsert.params?.[7], 'URGENT');
  assert.equal(noticeInsert.params?.[9], '["ADMIN"]');

  const bellUpdate = calls.find((c) => c.sql.includes('UPDATE public.admin_notifications') && c.sql.includes('is_read = CASE'));
  assert.ok(bellUpdate);
  assert.equal(bellUpdate.params?.[4], 'HIGH');
  assert.equal(bellUpdate.params?.[6], '/admin/admin_communication/communication_notices');
  assert.equal(bellUpdate.params?.[7], '["ADMIN"]');
  assert.equal(bellUpdate.params?.[8], true);
});

test('soft-deletes both admin_notices and admin_notifications when WHATSAPP-only, EXPIRED, or explicitly deleted', async () => {
  for (const record of [
    makeNotice({ deliveryChannels: ['WHATSAPP'] }),
    makeNotice({ status: 'EXPIRED' }),
  ]) {
    const calls: string[] = [];
    const executor = { query: async (sql: string) => { calls.push(sql); return []; } };
    const res = await syncNoticeToAdminNoticesAsync(executor, record);
    assert.equal(res.inAppBellSynced, false);
    assert.ok(calls.some((s) => s.includes('UPDATE public.admin_notices') && s.includes('deleted_at = NOW()')));
    assert.ok(calls.some((s) => s.includes('UPDATE public.admin_notifications') && s.includes('deleted_at = NOW()')));
  }

  const delCalls: string[] = [];
  await softDeleteSyncedAdminNoticesAsync({ query: async (sql: string) => { delCalls.push(sql); return []; } }, NOTICE_ID);
  assert.equal(delCalls.length, 2);
});

test('migration 080 requires active transaction and guards empty-table drops with row counts', async () => {
  const migration = new SuperadminCommunicationNoticesSyncRolesPriorityAndDropUnused1796600000080();
  await assert.rejects(() => migration.up({ isTransactionActive: false, query: async () => [] } as never), /transaction/);
  const calls: string[] = [];
  await migration.up({ isTransactionActive: true, query: async (sql: string) => { calls.push(sql); return []; } } as never);
  const ddl = calls.join('\n');
  assert.match(ddl, /ADD COLUMN IF NOT EXISTS target_roles/);
  assert.match(ddl, /ADD COLUMN IF NOT EXISTS source_notice_id/);
  assert.match(ddl, /UQ_admin_notifications_source_notice_branch/);
  assert.match(ddl, /valid_till ~ '\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$'/);
  assert.equal((ddl.match(/valid_till ~ '\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$'/g) ?? []).length, 2);
  assert.match(ddl, /IF v_aud_count = 0 THEN\s+DROP TABLE public\.superadmin_communication_notice_audiences;/);
  assert.match(ddl, /IF v_old_count = 0 THEN\s+DROP TABLE public\.superadmin_communication_notices;/);
  assert.doesNotMatch(ddl, /DROP TABLE.*CASCADE/i);
});
