import { ADMIN_COMMUNICATION_COMPLAINT_STATUS,getAdminCommunicationComplaintStatus } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import useQueryHook from '@/app/frontend_admin/admin_communication/communication_complaints/hooks/useAdminCommunicationComplaintsQuery';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { renderHook,waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach,describe,expect,it,vi } from 'vitest';

import adminNavigationEn from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/locales/admin_navigation_sidebar_en.json';
import adminNavigationHi from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/locales/admin_navigation_sidebar_hi.json';
const { fetchAdminCommunicationComplaintsMock } = vi.hoisted(() => ({ fetchAdminCommunicationComplaintsMock: vi.fn() }));
vi.mock('@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints_api', () => ({ fetchAdminCommunicationComplaints: fetchAdminCommunicationComplaintsMock }));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}

afterEach(() => { fetchAdminCommunicationComplaintsMock.mockReset(); });

describe('useAdminCommunicationComplaintsQuery', () => {
  it('loads list data through the module API adapter', async () => {
    fetchAdminCommunicationComplaintsMock.mockResolvedValue([]);
    const { client, wrapper } = createWrapper();
    const { result, unmount } = renderHook(() => useQueryHook(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
    expect(fetchAdminCommunicationComplaintsMock).toHaveBeenCalledTimes(1);
    unmount(); client.clear();
  });
});

describe('getAdminCommunicationComplaintStatus', () => {
  it('maps fixture-style status casing to a known UI status', () => {
    expect(getAdminCommunicationComplaintStatus('Open')).toBe(ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN);
    expect(getAdminCommunicationComplaintStatus('RESOLVED')).toBe(ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED);
  });
  it('normalizes supported In Progress spelling variations', () => {
    expect(getAdminCommunicationComplaintStatus('In Progress')).toBe(ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS);
    expect(getAdminCommunicationComplaintStatus('in-progress')).toBe(ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS);
    expect(getAdminCommunicationComplaintStatus('IN_PROGRESS')).toBe(ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS);
  });
  it('does not silently reinterpret unknown backend status values', () => {
    expect(getAdminCommunicationComplaintStatus('awaiting_manager')).toBe('Unknown');
    expect(getAdminCommunicationComplaintStatus('')).toBe('Unknown');
  });
});

describe('route loading/error boundary localization contract', () => {
  it('uses only keys present in the shared English and Hindi ADMIN_NAVIGATION catalogs', () => {
    for (const messages of [adminNavigationEn.ADMIN_NAVIGATION, adminNavigationHi.ADMIN_NAVIGATION]) {
      expect(messages).toHaveProperty('ROUTE_ERROR_TITLE');
      expect(messages).toHaveProperty('ROUTE_ERROR_DESCRIPTION');
      expect(messages).toHaveProperty('ROUTE_ERROR_RETRY');
      expect(messages).toHaveProperty('LOADING_PAGE');
    }
  });

  it('forwards limit=100, status mapping, search, and studentName via API adapter', async () => {
    vi.resetModules();
    vi.doUnmock('@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints_api');
    const apiFetchMock = vi.fn();
    vi.doMock('@/app/frontend_admin/lib/api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/app/frontend_admin/lib/api')>();
      return { ...actual, apiFetch: apiFetchMock };
    });

    const { fetchAdminCommunicationComplaints, createAdminCommunicationComplaint } = await import(
      '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints_api'
    );

    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'ADMIN.COMPLAINTS_LISTED',
      requestId: 'req-cmp-1',
      statusCode: 200,
      data: [
        {
          id: '44444444-4444-4444-8444-444444444444',
          branchId: '22222222-2222-4222-8222-222222222222',
          branchName: 'Main Center',
          anonymous: false,
          subject: 'AC Issue',
          description: 'Filter needs cleaning',
          status: 'IN_PROGRESS',
          priority: 'URGENT',
          studentName: 'Rahul Sharma',
          createdAt: '2026-12-15T10:00:00.000Z',
        },
      ],
    });

    const listed = await fetchAdminCommunicationComplaints({ status: 'In Progress', search: 'Rahul' });
    const listUrl = String(apiFetchMock.mock.calls[0]?.[0] ?? '');
    expect(listUrl).toContain('status=IN_PROGRESS');
    expect(listUrl).toContain('search=Rahul');
    expect(listUrl).toContain('limit=100');
    expect(listed[0]?.studentName).toBe('Rahul Sharma');

    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'ADMIN.COMPLAINT_CREATED',
      requestId: 'req-cmp-create-1',
      statusCode: 201,
      data: { id: '55555555-5555-4555-8555-555555555555' },
    });

    await createAdminCommunicationComplaint({
      branchId: '22222222-2222-4222-8222-222222222222',
      subject: 'AC Issue',
      description: 'Filter needs cleaning',
      studentName: 'Rahul Sharma',
      priority: 'URGENT',
    });
    const postBody = JSON.parse(String(apiFetchMock.mock.calls[1]?.[1]?.body ?? '{}'));
    expect(postBody.studentName).toBe('Rahul Sharma');
    expect(postBody.priority).toBe('URGENT');
    vi.doUnmock('@/app/frontend_admin/lib/api');
  });
});
