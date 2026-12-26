import {
  ADMIN_BLACKLIST_QUERY_KEYS,
  buildBlacklistScopeKey,
} from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.url_config';
import enMessages from '@/app/frontend_admin/admin_members/members_blacklist/locales/admin_members_blacklist_en.json';
import hiMessages from '@/app/frontend_admin/admin_members/members_blacklist/locales/admin_members_blacklist_hi.json';
import { escapeBlacklistHtml } from '@/app/frontend_admin/admin_members/members_blacklist/utils/adminMembersBlacklistCsvExcel';
import { resolveAdminMembersBlacklistErrorMessage } from '@/app/frontend_admin/admin_members/members_blacklist/utils/resolveAdminMembersBlacklistErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

const tEn = (key: string) =>
  (enMessages.ADMIN_BLACKLIST as Record<string, string>)[key] ?? key;

describe('Unit 5 — members_blacklist enhancements & regressions', () => {
  it('exports strictly _ROUTES and _API from url_config (Rule 11)', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_MEMBERS_BLACKLIST_API',
      'ADMIN_MEMBERS_BLACKLIST_ROUTES',
    ]);
  });

  it('escapes all 5 HTML entities in escapeBlacklistHtml', () => {
    const out = escapeBlacklistHtml(`& < > " '`);
    expect(out).toBe('&amp; &lt; &gt; &quot; &#39;');
  });

  it('masks raw network, timeout, 5xx, and internal backend error codes', () => {
    expect(resolveAdminMembersBlacklistErrorMessage(new Error('Failed to fetch'), tEn)).toBe(
      enMessages.ADMIN_BLACKLIST.ERRORS_NETWORK,
    );
    const abortErr = new Error('timed out');
    abortErr.name = 'AbortError';
    expect(resolveAdminMembersBlacklistErrorMessage(abortErr, tEn)).toBe(
      enMessages.ADMIN_BLACKLIST.ERRORS_TIMEOUT,
    );
    expect(
      resolveAdminMembersBlacklistErrorMessage(
        new ApiResponseError('DB_LOCKED: stack trace', { statusCode: 500 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_BLACKLIST.LOAD_FAILED);
    expect(
      resolveAdminMembersBlacklistErrorMessage(
        new ApiResponseError('BLACKLIST_SCOPE_DENIED', { statusCode: 403 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_BLACKLIST.LOAD_FAILED);
    expect(
      resolveAdminMembersBlacklistErrorMessage(
        new ApiResponseError('Member is already blacklisted.', { statusCode: 409 }),
        tEn,
      ),
    ).toBe('Member is already blacklisted.');
    expect(
      resolveAdminMembersBlacklistErrorMessage(
        new ApiResponseError('Upstream timeout', { statusCode: 504 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_BLACKLIST.ERRORS_TIMEOUT);
    expect(
      resolveAdminMembersBlacklistErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_BLACKLIST.ERRORS_NETWORK);
    expect(
      resolveAdminMembersBlacklistErrorMessage(
        new ApiResponseError('violates foreign key constraint', { statusCode: 400 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_BLACKLIST.LOAD_FAILED);
  });

  it('isolates query keys by userId and role while preserving backward-compatible base shape', () => {
    expect(ADMIN_BLACKLIST_QUERY_KEYS.list({ branchId: 'br-1' })).toEqual([
      'admin_blacklist',
      'list',
      { libraryId: null, branchId: 'br-1' },
      {},
    ]);
    expect(
      buildBlacklistScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).not.toBe(
      buildBlacklistScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u2', role: 'library_owner' }),
    );
    expect(
      ADMIN_BLACKLIST_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).toEqual([
      'admin_blacklist',
      'list',
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' },
      {},
    ]);
  });

  it('keeps EN and HI ADMIN_BLACKLIST locale key sets in 1:1 parity', () => {
    expect(Object.keys(hiMessages.ADMIN_BLACKLIST).sort()).toEqual(
      Object.keys(enMessages.ADMIN_BLACKLIST).sort(),
    );
  });
});
