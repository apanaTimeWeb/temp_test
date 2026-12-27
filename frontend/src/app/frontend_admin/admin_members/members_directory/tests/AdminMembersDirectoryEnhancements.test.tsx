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
import { render, screen, fireEvent, renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useAdminMembersDirectoryMutations } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryMutations';
import AdminMembersMemberTable from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberTable';
import * as dirApi from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import { fetchAdminMembersDirectoryOptions } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import * as libApi from '@/lib/api';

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

  it('preserves occupied seat/locker on edit when unresolved and sends null only when explicitly cleared', async () => {
    const updateSpy = vi.spyOn(dirApi, 'updateAdminDirectoryMember').mockResolvedValue(null);
    const apiSpy = vi.spyOn(libApi, 'apiFetch').mockResolvedValue({ success: true, message: 'OK', requestId: 'r1', data: { plans: [], shifts: [], seats: [], lockers: [] } });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>
        <NextIntlClientProvider locale="en" messages={enMessages}>{children}</NextIntlClientProvider>
      </QueryClientProvider>
    );
    const occupiedMember = {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Riya', email: 'riya@example.com', phone: '9876543210',
      plan: 'Monthly', status: 'Active' as const, expiryDate: '2026-12-31',
      seat: 'S-01', seatId: '55555555-5555-4555-8555-555555555555',
      locker: 'L-02', lockerId: '66666666-6666-4666-8666-666666666666',
    };
    const { result } = renderHook(() => useAdminMembersDirectoryMutations({
      selectedBranch: { id: '22222222-2222-4222-8222-222222222222', name: 'Main' },
      branches: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Main' }],
      memberOptions: { plans: [], shifts: [], seats: [{ id: '99999999-9999-4999-8999-999999999999', seatCode: 'S-99' }], lockers: [] },
      setActiveTab: vi.fn(), setViewingMember: vi.fn(), setEditingMember: vi.fn(),
    }), { wrapper });

    await act(async () => {
      result.current.handleSaveDemoMember(occupiedMember, { name: 'Riya Sharma', email: 'riya@example.com', phone: '9876543210', plan: 'Monthly', seat: 'S-01', locker: 'L-02' });
    });
    expect(updateSpy).toHaveBeenCalledTimes(1);
    const preservedPayload = updateSpy.mock.calls[0][1];
    expect('seatId' in preservedPayload).toBe(false);
    expect('lockerId' in preservedPayload).toBe(false);

    await act(async () => {
      result.current.handleSaveDemoMember(occupiedMember, { name: 'Riya Sharma', email: 'riya@example.com', phone: '9876543210', plan: 'Monthly', seat: '', locker: '' });
    });
    expect(updateSpy).toHaveBeenCalledTimes(2);
    expect(updateSpy.mock.calls[1][1].seatId).toBeNull();
    expect(updateSpy.mock.calls[1][1].lockerId).toBeNull();

    await fetchAdminMembersDirectoryOptions('22222222-2222-4222-8222-222222222222', occupiedMember.id);
    expect(apiSpy).toHaveBeenCalledWith(expect.stringContaining(`includeMemberId=${occupiedMember.id}`), expect.objectContaining({ method: 'GET' }));
    updateSpy.mockRestore();
    apiSpy.mockRestore();
  });

  it('guards empty phone before wa.me/, makes Actions sticky, and exposes mobile Delete button', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const onDelete = vi.fn();
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminMembersMemberTable
          members={[{ id: 'M-1', name: 'NoPhone User', email: 'np@example.com', phone: '—', plan: 'Monthly', status: 'Active', expiryDate: '2026-12-31' }]}
          onSelectMember={vi.fn()}
          onAction={vi.fn()}
          onDeleteMember={onDelete}
        />
      </NextIntlClientProvider>,
    );
    const actionsHeader = screen.getByRole('columnheader', { name: 'Actions' });
    expect(actionsHeader.className).toContain('sticky');
    expect(actionsHeader.className).toContain('end-0');
    const waButtons = screen.getAllByRole('button', { name: /Chat with NoPhone User on WhatsApp/i });
    fireEvent.click(waButtons[0]);
    fireEvent.click(waButtons[1]);
    expect(openSpy).not.toHaveBeenCalled();
    const deleteButtons = screen.getAllByRole('button', { name: 'Delete NoPhone User' });
    expect(deleteButtons.length).toBe(2);
    fireEvent.click(deleteButtons[1]);
    expect(onDelete).toHaveBeenCalledTimes(1);
    openSpy.mockRestore();
  });

  it('continues bounded multi-page fetch when totalPages metadata is omitted', async () => {
    const page1 = Array.from({ length: 2 }, (_, i) => ({ id: `id-${i + 1}`, name: `M${i + 1}`, email: `m${i}@e.com`, phone: '9876543210', status: 'ACTIVE', expiryDate: '2026-12-31' }));
    const page2 = [{ id: 'id-3', name: 'M3', email: 'm3@e.com', phone: '9876543210', status: 'ACTIVE', expiryDate: '2026-12-31' }];
    const apiSpy = vi.spyOn(libApi, 'apiFetch')
      .mockResolvedValueOnce({ success: true, message: 'OK', requestId: 'p1', data: page1 })
      .mockResolvedValueOnce({ success: true, message: 'OK', requestId: 'p2', data: page2 });
    const rows = await dirApi.fetchAdminMembersDirectory(undefined, { limit: 2, maxPages: 5 });
    expect(rows.map((r) => r.id)).toEqual(['id-1', 'id-2', 'id-3']);
    expect(apiSpy).toHaveBeenCalledTimes(2);
    apiSpy.mockRestore();
  });
});
