import {
  createAdminMemberMetadataOption,
  deleteAdminMemberMetadataOption,
  fetchAdminMemberMetadataOptions,
  fetchAdminMemberRenewalReminders,
  recordAdminMemberRenewalReminder,
} from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_metadata.api';
import { ADMIN_MEMBERS_DIRECTORY_API } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import { useAdminMembersDirectoryDerived } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryDerived';
import enMessages from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_en.json';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { toast } from '@/lib/toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FUTURE_EXPIRY = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);

const MEMBERS: AdminMembersMember[] = [
  {
    id: 'mem-1111',
    name: 'Aarav Sharma',
    email: 'aarav1@example.test',
    phone: '9876543210',
    plan: 'Monthly',
    status: 'Active',
    expiryDate: FUTURE_EXPIRY,
  },
  {
    id: 'mem-2222',
    name: 'Aarav Sharma',
    email: 'aarav2@example.test',
    phone: '9876543211',
    plan: 'Monthly',
    status: 'Active',
    expiryDate: FUTURE_EXPIRY,
  },
];

const BRANCHES = [{ id: 'br-1', name: 'Main Branch' }];

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function TestQueryIntlWrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={enMessages}>
          {children}
        </NextIntlClientProvider>
      </QueryClientProvider>
    );
  };
}

describe('AD-U17-B14 metadata options and renewal reminders persistence', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset();
    vi.mocked(toast.error).mockReset();
    vi.mocked(toast.success).mockReset();
    vi.stubGlobal('open', vi.fn(() => null));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('surfaces unmocked and failed GET calls as errors instead of swallowing them to empty arrays', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce(undefined);
    await expect(fetchAdminMemberMetadataOptions('CATEGORY')).rejects.toThrow('Failed to load metadata options.');
    expect(apiFetch).toHaveBeenCalledWith(
      `${ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS}?kind=CATEGORY`,
      { method: 'GET' },
    );

    vi.mocked(apiFetch).mockRejectedValueOnce(new Error('Network down'));
    await expect(fetchAdminMemberRenewalReminders()).rejects.toThrow('Network down');
    expect(apiFetch).toHaveBeenCalledWith(
      ADMIN_MEMBERS_DIRECTORY_API.RENEWAL_REMINDERS,
      { method: 'GET' },
    );
  });

  it('sends Idempotency-Key on create, delete, and renewal-reminder API calls', async () => {
    const key = '11111111-1111-4111-8111-111111111111';
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>)
      .mockResolvedValueOnce({
        success: true,
        message: 'Created',
        requestId: 'r1',
        data: { id: 'opt-1', kind: 'CATEGORY', value: 'UPSC', createdAt: '2026-12-25T00:00:00Z' },
      })
      .mockResolvedValueOnce({ success: true, message: 'Deleted', requestId: 'r2', data: null })
      .mockResolvedValueOnce({
        success: true,
        message: 'Recorded',
        requestId: 'r3',
        data: { id: 'rem-1', memberId: 'mem-1111', branchId: 'br-1', remindedAt: '2026-12-25T00:00:00Z', channel: 'WHATSAPP' },
      });

    const created = await createAdminMemberMetadataOption({ kind: 'CATEGORY', value: 'UPSC' }, key);
    expect(created?.id).toBe('opt-1');
    expect(apiFetch).toHaveBeenCalledWith(
      ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS,
      expect.objectContaining({ method: 'POST', idempotencyKey: key }),
    );

    expect(await deleteAdminMemberMetadataOption('opt-1', key)).toBe(true);
    expect(apiFetch).toHaveBeenCalledWith(
      ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTION_DELETE('opt-1'),
      expect.objectContaining({ method: 'DELETE', idempotencyKey: key }),
    );

    const reminder = await recordAdminMemberRenewalReminder('mem-1111', { channel: 'WHATSAPP' }, key);
    expect(reminder?.memberId).toBe('mem-1111');
    expect(apiFetch).toHaveBeenCalledWith(
      ADMIN_MEMBERS_DIRECTORY_API.MEMBER_RENEWAL_REMINDER('mem-1111'),
      expect.objectContaining({ method: 'POST', idempotencyKey: key }),
    );
  });

  it('hydrates custom categories, departments, and reminders strictly by memberId', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockImplementation(async (url: unknown) => {
      if (url === ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS) {
        return {
          success: true,
          message: 'OK',
          requestId: 'meta-1',
          data: [
            { id: 'cat-1', kind: 'CATEGORY', value: 'UPSC', createdAt: '2026-12-25T00:00:00Z' },
            { id: 'dep-1', kind: 'DEPARTMENT', value: 'Civil Services', createdAt: '2026-12-25T00:00:00Z' },
          ],
        };
      }
      if (url === ADMIN_MEMBERS_DIRECTORY_API.RENEWAL_REMINDERS) {
        return {
          success: true,
          message: 'OK',
          requestId: 'rem-1',
          data: [
            { id: 'rr-1', memberId: 'mem-1111', branchId: 'br-1', remindedAt: '2026-12-25T00:00:00Z', channel: 'WHATSAPP' },
          ],
        };
      }
      return { success: true, message: 'OK', requestId: 'noop', data: [] };
    });

    const scope = { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' };
    const { result } = renderHook(() => useAdminMembersDirectoryDerived(MEMBERS, BRANCHES, scope, true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.categories.some((c) => c.name === 'UPSC')).toBe(true);
      expect(result.current.departments.some((d) => d.name === 'Civil Services')).toBe(true);
      expect(result.current.renewals.find((r) => r.memberId === 'mem-1111')?.reminderRecorded).toBe(true);
    });
    expect(result.current.renewals.find((r) => r.memberId === 'mem-2222')?.reminderRecorded).toBe(false);
  });

  it('persists new category via POST /metadata-options and rolls back with error toast on failure', async () => {
    let shouldFailPost = false;
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockImplementation(async (url: unknown, init?: unknown) => {
      const method = (init as { method?: string } | undefined)?.method ?? 'GET';
      if (method === 'GET') return { success: true, message: 'OK', requestId: 'g', data: [] };
      if (method === 'POST' && url === ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS) {
        if (shouldFailPost) throw new ApiResponseError('Server error', { statusCode: 500 });
        const body = JSON.parse(String((init as { body?: string }).body ?? '{}')) as { kind: string; value: string };
        return {
          success: true,
          message: 'Created',
          requestId: 'p',
          data: { id: 'cat-new', kind: body.kind, value: body.value, createdAt: '2026-12-25T00:00:00Z' },
        };
      }
      return { success: true, message: 'OK', requestId: 'x', data: [] };
    });

    const scope = { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' };
    const { result } = renderHook(() => useAdminMembersDirectoryDerived(MEMBERS, BRANCHES, scope, true), {
      wrapper: createWrapper(),
    });

    act(() => {
      expect(result.current.createCategory('GATE')).toBe('created');
    });
    expect(result.current.categories.some((c) => c.name === 'GATE')).toBe(true);
    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledWith(
        ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS,
        expect.objectContaining({
          method: 'POST',
          idempotencyKey: expect.stringMatching(UUID_V4),
          body: JSON.stringify({ kind: 'CATEGORY', value: 'GATE' }),
        }),
      );
    });

    shouldFailPost = true;
    act(() => {
      expect(result.current.createCategory('JEE')).toBe('created');
    });
    expect(result.current.categories.some((c) => c.name === 'JEE')).toBe(true);
    await waitFor(() => {
      expect(result.current.categories.some((c) => c.name === 'JEE')).toBe(false);
      expect(toast.error).toHaveBeenCalledWith(
        enMessages.ADMIN_MEMBERS.CATEGORY_CREATE_FAILED,
        expect.objectContaining({ id: 'admin-members-category-save-error' }),
      );
    });
  });

  it('persists renewal reminder keyed by memberId and rolls back with error toast on failure', async () => {
    const persistedReminders: Array<Record<string, unknown>> = [];
    let rejectMem2: ((reason?: unknown) => void) | undefined;
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockImplementation(async (url: unknown, init?: unknown) => {
      const method = (init as { method?: string } | undefined)?.method ?? 'GET';
      if (method === 'GET' && url === ADMIN_MEMBERS_DIRECTORY_API.RENEWAL_REMINDERS) {
        return { success: true, message: 'OK', requestId: 'g', data: [...persistedReminders] };
      }
      if (method === 'GET') return { success: true, message: 'OK', requestId: 'g', data: [] };
      if (method === 'POST' && url === ADMIN_MEMBERS_DIRECTORY_API.MEMBER_RENEWAL_REMINDER('mem-2222')) {
        return new Promise((_resolve, reject) => {
          rejectMem2 = reject;
        });
      }
      if (method === 'POST' && url === ADMIN_MEMBERS_DIRECTORY_API.MEMBER_RENEWAL_REMINDER('mem-1111')) {
        const record = { id: 'rr-new', memberId: 'mem-1111', branchId: 'br-1', remindedAt: '2026-12-25T00:00:00Z', channel: 'WHATSAPP' };
        persistedReminders.push(record);
        return { success: true, message: 'OK', requestId: 'p1', data: record };
      }
      return { success: true, message: 'OK', requestId: 'x', data: [] };
    });

    const scope = { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' };
    const { result } = renderHook(() => useAdminMembersDirectoryDerived(MEMBERS, BRANCHES, scope, true), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.recordRenewalReminder('mem-1111');
    });
    expect(result.current.renewals.find((r) => r.memberId === 'mem-1111')?.reminderRecorded).toBe(true);
    expect(result.current.renewals.find((r) => r.memberId === 'mem-2222')?.reminderRecorded).toBe(false);

    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledWith(
        ADMIN_MEMBERS_DIRECTORY_API.MEMBER_RENEWAL_REMINDER('mem-1111'),
        expect.objectContaining({
          method: 'POST',
          idempotencyKey: expect.stringMatching(UUID_V4),
          body: JSON.stringify({ channel: 'WHATSAPP' }),
        }),
      );
    });

    act(() => {
      result.current.recordRenewalReminder('mem-2222');
    });
    expect(result.current.renewals.find((r) => r.memberId === 'mem-2222')?.reminderRecorded).toBe(true);
    await act(async () => {
      rejectMem2?.(new ApiResponseError('Reminder failed', { statusCode: 500 }));
    });
    await waitFor(() => {
      expect(result.current.renewals.find((r) => r.memberId === 'mem-2222')?.reminderRecorded).toBe(false);
      expect(toast.error).toHaveBeenCalledWith(
        enMessages.ADMIN_MEMBERS.RENEWAL_REMINDER_FAILED,
        expect.objectContaining({ id: 'admin-members-renewal-reminder-error' }),
      );
    });
    expect(result.current.renewals.find((r) => r.memberId === 'mem-1111')?.reminderRecorded).toBe(true);
  });

  it('rolls back deleted hydrated metadata option on DELETE failure', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockImplementation(async (url: unknown, init?: unknown) => {
      const method = (init as { method?: string } | undefined)?.method ?? 'GET';
      if (method === 'GET' && url === ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS) {
        return {
          success: true,
          message: 'OK',
          requestId: 'meta-del',
          data: [{ id: 'opt-del-1', kind: 'CATEGORY', value: 'NEET', createdAt: '2026-12-25T00:00:00Z' }],
        };
      }
      if (method === 'DELETE' && url === ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTION_DELETE('opt-del-1')) {
        throw new ApiResponseError('Delete failed', { statusCode: 500 });
      }
      return { success: true, message: 'OK', requestId: 'g2', data: [] };
    });

    const scope = { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' };
    const { result } = renderHook(() => useAdminMembersDirectoryDerived(MEMBERS, BRANCHES, scope, true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.categories.some((c) => c.name === 'NEET')).toBe(true);
    });

    act(() => {
      result.current.deleteCategory('NEET');
    });
    expect(result.current.categories.some((c) => c.name === 'NEET')).toBe(false);

    await waitFor(() => {
      expect(result.current.categories.some((c) => c.name === 'NEET')).toBe(true);
      expect(toast.error).toHaveBeenCalledWith(
        enMessages.ADMIN_MEMBERS.METADATA_OPTION_DELETE_FAILED,
        expect.objectContaining({ id: 'admin-members-metadata-delete-error' }),
      );
    });
  });
});
