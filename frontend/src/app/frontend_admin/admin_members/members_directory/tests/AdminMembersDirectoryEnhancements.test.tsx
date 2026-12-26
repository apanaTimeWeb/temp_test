import {
  ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS,
  buildMembersScopeKey,
} from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import AdminMembersDirectoryBulkWhatsAppModal from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryBulkWhatsAppModal';
import AdminMembersDirectoryMemberForm from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberForm';
import * as urlConfig from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import type useAdminMembersDirectoryMain from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryMain';
import enMessages from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_en.json';
import hiMessages from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_hi.json';
import { sanitizeMemberPrefillParams } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryFormHelpers';
import { buildAdminMembersDemoExcel } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectorySpreadsheet';
import { resolveAdminMembersDirectoryErrorMessage } from '@/app/frontend_admin/admin_members/members_directory/utils/resolveAdminMembersDirectoryErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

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
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('socket hang up', { errorCode: 'NETWORK_ERROR' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.ERRORS_NETWORK);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('request failed', { errorCode: 'TIMEOUT' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.ERRORS_TIMEOUT);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('relation "admin_members" does not exist', { statusCode: 400 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.LOAD_FAILED);
    expect(
      resolveAdminMembersDirectoryErrorMessage(
        new ApiResponseError('QueryFailedError: duplicate key violates constraint', { statusCode: 409 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_MEMBERS.LOAD_FAILED);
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

  it('sanitizes ?view=add&name=...&phone=... enquiry prefill params and prefills Add Member form (AD-U17-B08)', () => {
    expect(sanitizeMemberPrefillParams({ view: 'add', name: 'Priya', phone: '9876543210' })).toEqual({
      name: 'Priya',
      phone: '9876543210',
    });
    expect(sanitizeMemberPrefillParams({ view: 'all', name: 'Priya', phone: '9876543210' })).toEqual({
      name: '',
      phone: '',
    });
    const overlong = sanitizeMemberPrefillParams({
      view: 'add',
      name: `  ${'A'.repeat(150)}\u0007  `,
      phone: '+91 98765-43210-99999',
    });
    expect(overlong.name.length).toBe(120);
    expect(overlong.phone).toBe('+919876543210999');
    expect(overlong.phone.length).toBeLessThanOrEqual(16);

    const model = {
      activeTab: 'add',
      editingMember: null,
      dummyMembers: [],
      memberOptions: { plans: [], shifts: [], seats: [], lockers: [] },
      prefillMember: { name: 'Priya', phone: '9876543210' },
      handleAddMember: vi.fn(),
      handleSaveDemoMember: vi.fn(),
      setEditingMember: vi.fn(),
      setActiveTab: vi.fn(),
    } as unknown as ReturnType<typeof useAdminMembersDirectoryMain>;
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminMembersDirectoryMemberForm model={model} />
      </NextIntlClientProvider>,
    );
    expect((screen.getByLabelText('Full name') as HTMLInputElement).value).toBe('Priya');
    expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toBe('9876543210');
    expect(screen.getByLabelText('Category (Optional)')).toBeTruthy();
    expect(screen.getByLabelText('Department (Optional)')).toBeTruthy();
  });
});
