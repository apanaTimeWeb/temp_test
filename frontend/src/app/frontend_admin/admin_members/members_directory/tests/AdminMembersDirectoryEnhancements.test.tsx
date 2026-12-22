import {
  ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS,
  buildMembersScopeKey,
} from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import AdminMembersDirectoryBulkWhatsAppModal from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryBulkWhatsAppModal';
import * as urlConfig from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import enMessages from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_en.json';
import hiMessages from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_hi.json';
import { buildAdminMembersDemoExcel } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectorySpreadsheet';
import { resolveAdminMembersDirectoryErrorMessage } from '@/app/frontend_admin/admin_members/members_directory/utils/resolveAdminMembersDirectoryErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

const tEn = (key: string) => {
  const value = (enMessages.ADMIN_MEMBERS as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : key;
};

describe('Unit 3 — members_directory enhancements & regressions', () => {
  it('exports strictly _ROUTES and _API from url_config (Rule 11)', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_MEMBERS_DIRECTORY_API',
      'ADMIN_MEMBERS_DIRECTORY_ROUTES',
    ]);
  });

  it('masks raw network, timeout, 5xx, and internal backend error codes', () => {
    expect(resolveAdminMembersDirectoryErrorMessage(new Error('Failed to fetch'), tEn)).toBe(
      enMessages.ADMIN_MEMBERS.ERRORS_NETWORK,
    );
    const abortErr = new Error('request timed out');
    abortErr.name = 'AbortError';
    expect(resolveAdminMembersDirectoryErrorMessage(abortErr, tEn)).toBe(
      enMessages.ADMIN_MEMBERS.ERRORS_TIMEOUT,
    );
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('SQL_ERROR: secret table dump', { statusCode: 500 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.LOAD_FAILED);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('MEMBER_SCOPE_DENIED', { statusCode: 403 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.LOAD_FAILED);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('Phone number already exists.', { statusCode: 409 }),
        tEn,
      ),
    ).toBe('Phone number already exists.');
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('Gateway timeout', { statusCode: 504 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.ERRORS_TIMEOUT);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.LIMIT.EXCEEDED' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.ERRORS_QUOTA_LIMIT_EXCEEDED);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.SUSPENDED' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.ERRORS_SUBSCRIPTION_SUSPENDED);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.EXPIRED' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.ERRORS_SUBSCRIPTION_EXPIRED);
  });

  it('isolates query keys by userId and role while preserving backward-compatible base shape', () => {
    expect(
      ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.list({ branchId: 'br-1' }),
    ).toEqual([
      'admin_members_directory',
      'list',
      { libraryId: null, branchId: 'br-1' },
      {},
    ]);
    expect(
      buildMembersScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).not.toBe(
      buildMembersScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u2', role: 'library_owner' }),
    );
    expect(
      ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).toEqual([
      'admin_members_directory',
      'list',
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' },
      {},
    ]);
  });

  it('escapes HTML entities and neutralizes formula injection in Excel export with dynamic currency precision', () => {
    const html = buildAdminMembersDemoExcel([
      {
        id: 'MEM-XSS',
        name: '=HYPERLINK("http://evil") & <script>alert("x")</script>',
        email: 'test@example.com',
        phone: '+919999999999',
        plan: 'Standard',
        status: 'Active',
        expiryDate: '2026-12-31',
        dueFeeMinor: 1500,
        currencyCode: 'JPY',
      },
    ]);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&amp;');
    expect(html).toContain('&#39;=');
    expect(html).toContain('<td>1500</td>');
  });

  it('renders native accessible progress bar inside BulkWhatsAppModal', () => {
    render(
      <AdminMembersDirectoryBulkWhatsAppModal
        isOpen
        onClose={() => {}}
        members={[
          {
            id: 'M-1',
            name: 'Aarav',
            email: 'a@example.com',
            phone: '9876543210',
            plan: 'Monthly',
            status: 'Active',
            expiryDate: '2026-12-31',
          },
        ]}
      />,
    );
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-label')).toContain('WhatsApp sending progress');
  });

  it('keeps EN and HI ADMIN_MEMBERS locale key sets in 1:1 parity', () => {
    expect(Object.keys(hiMessages.ADMIN_MEMBERS).sort()).toEqual(
      Object.keys(enMessages.ADMIN_MEMBERS).sort(),
    );
  });
});
