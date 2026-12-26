import {
  ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS,
  buildAutoSuspendScopeKey,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_auto_suspend/config/admin_finance_auto_suspend.url_config';
import en from '@/app/frontend_admin/admin_finance/finance_auto_suspend/locales/admin_finance_auto_suspend_en.json';
import hi from '@/app/frontend_admin/admin_finance/finance_auto_suspend/locales/admin_finance_auto_suspend_hi.json';
import {
  escapeAutoSuspendCsvCell,
  formatLocalAutoSuspendExportDate,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendExport';
import { mapSuspendedMemberRow } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendMapper';
import { resolveAdminFinanceAutoSuspendErrorMessage } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/resolveAdminFinanceAutoSuspendErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_finance_auto_suspend enhancements & security regressions', () => {
  it('strictly exports only ROUTES and API from url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_FINANCE_AUTO_SUSPEND_API',
      'ADMIN_FINANCE_AUTO_SUSPEND_ROUTES',
    ]);
    expect(urlConfig.ADMIN_FINANCE_AUTO_SUSPEND_ROUTES.ROOT).toBe('/admin/admin_finance/finance_auto_suspend');
    expect(urlConfig.ADMIN_FINANCE_AUTO_SUSPEND_API.RULES).toBe('/api/v1/admin/finance/auto-suspend/rules');
    expect(urlConfig.ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBERS).toBe('/api/v1/admin/finance/auto-suspend/members');
    expect(urlConfig.ADMIN_FINANCE_AUTO_SUSPEND_API.EXECUTE('b/1')).toBe(
      '/api/v1/admin/finance/auto-suspend/execute/b%2F1',
    );
    expect(urlConfig.ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBER_BY_ID('m/1')).toBe(
      '/api/v1/admin/finance/auto-suspend/members/m%2F1/restore',
    );
  });

  it('neutralizes CSV formula injection while preserving finite numbers', () => {
    expect(escapeAutoSuspendCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeAutoSuspendCsvCell('+cmd|"/C calc"')).toBe('"\'+cmd|""/C calc"""');
    expect(escapeAutoSuspendCsvCell(-250)).toBe('"-250"');
    expect(escapeAutoSuspendCsvCell(1800)).toBe('"1800"');
  });

  it('masks raw internal, SQL, Prisma, and stack error messages safely', () => {
    const msgs = { network: 'NET_ERR', timeout: 'TIME_ERR', generic: 'GEN_ERR' };
    expect(
      resolveAdminFinanceAutoSuspendErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SELECT * FROM members', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceAutoSuspendErrorMessage(
        new ApiResponseError('Unexpected upstream failure', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceAutoSuspendErrorMessage(
        new ApiResponseError('ADMIN.FINANCE_AUTO_SUSPEND.CONFLICT', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceAutoSuspendErrorMessage(
        new ApiResponseError('Gateway timeout', { statusCode: 504 }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceAutoSuspendErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceAutoSuspendErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        msgs,
      ),
    ).toBe('NET_ERR');
    expect(
      resolveAdminFinanceAutoSuspendErrorMessage(
        new ApiResponseError('Member already active.', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('Member already active.');
    expect(resolveAdminFinanceAutoSuspendErrorMessage(new Error('Failed to fetch'), msgs)).toBe('NET_ERR');
  });

  it('isolates query keys and scope keys across tenant, branch, user, and role', () => {
    const k1 = buildAutoSuspendScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    const k2 = buildAutoSuspendScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'LIBRARY_OWNER' });
    const k3 = buildAutoSuspendScopeKey({ libraryId: 'lib-2', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
    expect(
      ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' }),
    ).not.toEqual(
      ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules({ libraryId: 'lib-1', branchId: 'b-2', userId: 'u-1', role: 'ADMIN' }),
    );
  });

  it('formats local calendar export date without UTC day shift', () => {
    expect(formatLocalAutoSuspendExportDate(new Date(2026, 11, 20, 0, 15, 0))).toBe('2026-12-20');
  });

  it('prefers backend suspendedSince over updatedAt in mapSuspendedMemberRow', () => {
    const mapped = mapSuspendedMemberRow(
      {
        id: 'mem-2',
        name: 'Asha',
        suspendedSince: '2026-04-01T08:00:00.000Z',
        updatedAt: '2026-04-05T10:00:00.000Z',
        createdAt: '2026-03-01T10:00:00.000Z',
      },
      0,
      'Main',
      {},
    );
    expect(mapped.suspendedSince).toBe('2026-04-01');
  });

  it('keeps EN and HI locale parity for new auto-suspend error & post-restore seat prompt keys', () => {
    const requiredKeys = [
      'ERROR_NETWORK',
      'ERROR_TIMEOUT',
      'POST_RESTORE_SEAT_PROMPT_TITLE',
      'POST_RESTORE_SEAT_PROMPT_DESC',
      'POST_RESTORE_SEAT_CTA',
      'DISMISS_BANNER',
      'CANCEL',
      'QUEUE_HEADING',
    ] as const;
    for (const key of requiredKeys) {
      expect(en.ADMIN_FINANCE_AUTO_SUSPEND[key]).toBeTruthy();
      expect(hi.ADMIN_FINANCE_AUTO_SUSPEND[key]).toBeTruthy();
    }
    expect(urlConfig.ADMIN_FINANCE_AUTO_SUSPEND_ROUTES.SEATS_MATRIX).toBe('/admin/admin_seats/seats_matrix');
  });
});
