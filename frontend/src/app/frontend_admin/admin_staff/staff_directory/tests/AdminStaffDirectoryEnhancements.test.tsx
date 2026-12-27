import { describe, expect, it, vi } from 'vitest';
import {
  fetchAdminStaffActivity,
  fetchAdminStaffLoginHistory,
  fetchAdminStaffSessions,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import * as apiMod from '@/lib/api';
import {
  ADMIN_STAFF_DIRECTORY_QUERY_KEYS,
  buildStaffDirectoryScopeKey,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import { ADMIN_STAFF_DIRECTORY_ROUTES } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
import {
  ADMIN_STAFF_DIRECTORY_HTTP_STATUS,
  ADMIN_STAFF_DIRECTORY_SKELETON_KPIS,
  ADMIN_STAFF_DIRECTORY_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import {
  escapeStaffCsvCell,
  escapeStaffExcelCell,
} from '@/app/frontend_admin/admin_staff/staff_directory/utils/adminStaffDirectoryExports';
import {
  isStaffDirectoryConflictError,
  resolveAdminStaffDirectoryErrorMessage,
} from '@/app/frontend_admin/admin_staff/staff_directory/utils/resolveAdminStaffDirectoryErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';

describe('staff_directory enhancements', () => {
  it('sanitizes unsafe internal/Prisma/SQL/raw-code/5xx ApiResponseError messages', () => {
    const err = new ApiResponseError('PrismaClientKnownRequestError: SQL syntax stack trace', {
      statusCode: ADMIN_STAFF_DIRECTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    });
    expect(resolveAdminStaffDirectoryErrorMessage(err, { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffDirectoryErrorMessage(new ApiResponseError('STAFF_DIRECTORY_DB_ERROR'), { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffDirectoryErrorMessage(new ApiResponseError('relation "admin_staff" does not exist'), { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffDirectoryErrorMessage(new ApiResponseError('Gateway timeout', { statusCode: 504 }), { timeout: 'Timed out' })).toBe('Timed out');
    expect(resolveAdminStaffDirectoryErrorMessage(new ApiResponseError('Server crash', { statusCode: 500 }), { generic: 'Safe fallback' })).toBe('Safe fallback');
  });

  it('detects 409 conflicts and maps timeout/network errors safely', () => {
    const conflict = new ApiResponseError('duplicate', {
      statusCode: ADMIN_STAFF_DIRECTORY_HTTP_STATUS.CONFLICT,
    });
    const timeout = new ApiResponseError('timeout', {
      statusCode: ADMIN_STAFF_DIRECTORY_HTTP_STATUS.REQUEST_TIMEOUT,
    });
    const network = new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' });
    expect(isStaffDirectoryConflictError(conflict)).toBe(true);
    expect(resolveAdminStaffDirectoryErrorMessage(timeout, { timeout: 'Timed out' })).toBe('Timed out');
    expect(resolveAdminStaffDirectoryErrorMessage(network, { network: 'No internet' })).toBe('No internet');
    expect(
      resolveAdminStaffDirectoryErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.LIMIT.EXCEEDED' }),
        { quotaExceeded: 'Staff quota full' },
      ),
    ).toBe('Staff quota full');
    expect(
      resolveAdminStaffDirectoryErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.SUSPENDED' }),
        { subscriptionSuspended: 'Plan suspended' },
      ),
    ).toBe('Plan suspended');
    expect(
      resolveAdminStaffDirectoryErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.EXPIRED' }),
        { subscriptionExpired: 'Plan expired' },
      ),
    ).toBe('Plan expired');
  });

  it('neutralizes formula injection and escapes HTML in CSV and Excel cells', () => {
    expect(escapeStaffCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapeStaffExcelCell('=1+1<script>&"\'')).toBe("&#39;=1+1&lt;script&gt;&amp;&quot;&#39;");
    expect(escapeStaffCsvCell(42)).toBe('"42"');
  });

  it('includes role, libraryId, branchId, and userId in query and scope keys', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };
    expect(buildStaffDirectoryScopeKey(scopeA)).not.toBe(buildStaffDirectoryScopeKey(scopeB));
    expect(ADMIN_STAFF_DIRECTORY_QUERY_KEYS.list(scopeA)).not.toEqual(
      ADMIN_STAFF_DIRECTORY_QUERY_KEYS.list(scopeB),
    );
    expect(ADMIN_STAFF_DIRECTORY_QUERY_KEYS.sessions(scopeA, 's-1')).not.toEqual(
      ADMIN_STAFF_DIRECTORY_QUERY_KEYS.sessions(scopeB, 's-1'),
    );
  });

  it('exports stable skeleton keys and canonical root route', () => {
    expect(ADMIN_STAFF_DIRECTORY_SKELETON_KPIS.length).toBe(4);
    expect(ADMIN_STAFF_DIRECTORY_SKELETON_ROWS.length).toBe(5);
    expect(ADMIN_STAFF_DIRECTORY_ROUTES.ROOT).toBe('/admin/admin_staff/staff_directory');
  });

  it('paginates audit helpers safely across pages, terminates on hasNextPage=false/short page, and caps at 50 pages', async () => {
    const spy = vi.spyOn(apiMod, 'apiFetch');
    try {
      // Sessions: 2 pages terminated by hasNextPage: false
      spy.mockResolvedValueOnce({
        success: true,
        data: Array.from({ length: 100 }, (_, i) => ({ id: `s-${i}` })),
        meta: { total: 101, totalPages: 2, hasNextPage: true },
      } as never);
      spy.mockResolvedValueOnce({
        success: true,
        data: [{ id: 's-100' }],
        meta: { total: 101, totalPages: 2, hasNextPage: false },
      } as never);
      const sessions = await fetchAdminStaffSessions('br-1', 'st-1');
      expect(sessions).toHaveLength(101);
      expect(spy).toHaveBeenCalledTimes(2);

      // Login history: terminates cleanly on short page
      spy.mockClear();
      spy.mockResolvedValueOnce({
        success: true,
        data: [{ id: 'h-1' }, { id: 'h-2' }],
      } as never);
      const history = await fetchAdminStaffLoginHistory();
      expect(history).toHaveLength(2);
      expect(spy).toHaveBeenCalledTimes(1);

      // Activity: bounded at MAX_PAGES = 50 even if server claims more pages
      spy.mockClear();
      spy.mockImplementation(async (url: string | URL | Request) => {
        const rawUrl = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
        const pageNum = new URLSearchParams(rawUrl.split('?')[1] ?? '').get('page') ?? '1';
        return {
          success: true,
          data: Array.from({ length: 100 }, (_, i) => ({ id: `a-${pageNum}-${i}` })),
          meta: { total: 9999, totalPages: 100, hasNextPage: true },
        } as never;
      });
      const activity = await fetchAdminStaffActivity('br-1');
      expect(spy).toHaveBeenCalledTimes(50);
      expect(activity).toHaveLength(5000);
    } finally {
      spy.mockRestore();
    }
  });
});
