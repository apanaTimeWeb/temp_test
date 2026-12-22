// RESPONSIBILITY: Source-level test coverage for libraries_overview hook (TanStack Query v5 + retry-safe Idempotency-Key reuse).
import { createElement, type PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useSuperadminLibrariesOverview } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview';
import { SUPERADMIN_LIBRARIES_INITIAL_FIXTURES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/mocks/fixtures/SuperadminLibrariesOverviewMockFixtures';
import * as librariesApi from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';

vi.mock('@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api', () => ({
  fetchLibrariesDirectory: vi.fn(),
  createLibraryDirectoryEntry: vi.fn(),
  updateLibraryDirectoryEntry: vi.fn(),
  updateLibraryStatus: vi.fn(),
  updateLibrarySettings: vi.fn(),
  createLibraryAdminAccount: vi.fn(),
  startLibraryImpersonation: vi.fn(),
  deleteLibraryDirectoryEntry: vi.fn(),
}));

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function LibrariesOverviewWrapper({ children }: PropsWithChildren) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

describe('useSuperadminLibrariesOverview', () => {
  it('updates only the selected library via API and rejects unknown IDs', async () => {
    const initial = SUPERADMIN_LIBRARIES_INITIAL_FIXTURES.map((item) => ({ ...item }));
    const first = initial[0];
    const toggledStatus = String(first.status ?? '').toUpperCase() === 'ACTIVE' ? 'Maintenance' : 'Active';
    vi.mocked(librariesApi.fetchLibrariesDirectory)
      .mockResolvedValueOnce({ success: true, data: initial } as never)
      .mockResolvedValueOnce({
        success: true,
        data: initial.map((item) => (item.id === first.id ? { ...item, status: toggledStatus } : item)),
      } as never);
    vi.mocked(librariesApi.updateLibraryStatus).mockResolvedValueOnce({ success: true, data: {} } as never);

    const { result } = renderHook(() => useSuperadminLibrariesOverview(), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.libraries.length).toBeGreaterThan(0));
    expect(librariesApi.fetchLibrariesDirectory).toHaveBeenCalledWith({ limit: 100 });
    await act(async () => { await result.current.toggleStatus(first.id); });
    await waitFor(() => expect(result.current.libraries.find((item) => item.id === first.id)?.status).not.toBe(first.status));
    await expect(result.current.toggleStatus('missing-id')).rejects.toThrow(/Library not found|no longer available/i);
  });

  it('rejects empty city or code instead of inventing fallback location values', async () => {
    const initial = SUPERADMIN_LIBRARIES_INITIAL_FIXTURES.map((item) => ({ ...item }));
    vi.mocked(librariesApi.fetchLibrariesDirectory).mockResolvedValueOnce({ success: true, data: initial } as never);
    const { result } = renderHook(() => useSuperadminLibrariesOverview(), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await expect(result.current.createLibrary({ code: 'LIB99', name: 'Test Library', city: '' })).rejects.toThrow(/City/i);
  });

  it('reuses the same Idempotency-Key on retry and rotates after success', async () => {
    vi.mocked(librariesApi.fetchLibrariesDirectory).mockResolvedValue({ success: true, data: [] } as never);
    const createMock = vi.mocked(librariesApi.createLibraryDirectoryEntry);
    createMock.mockClear();
    createMock
      .mockResolvedValueOnce({ success: false, message: 'Temporary error' } as never)
      .mockResolvedValueOnce({ success: true, data: { id: 'lib-99' } } as never)
      .mockResolvedValueOnce({ success: true, data: { id: 'lib-100' } } as never);

    const { result } = renderHook(() => useSuperadminLibrariesOverview(), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await expect(result.current.createLibrary({ code: 'LIB99', name: 'Retry Lib', city: 'Delhi' })).rejects.toThrow(/Failed to create library/);
    await act(async () => { await result.current.createLibrary({ code: 'LIB99', name: 'Retry Lib', city: 'Delhi' }); });
    await act(async () => { await result.current.createLibrary({ code: 'LIB99', name: 'New Intent', city: 'Delhi' }); });

    const [firstKey, retryKey, newIntentKey] = createMock.mock.calls.map((c) => c[1]);
    expect(retryKey).toBe(firstKey);
    expect(newIntentKey).not.toBe(firstKey);
  });
});
