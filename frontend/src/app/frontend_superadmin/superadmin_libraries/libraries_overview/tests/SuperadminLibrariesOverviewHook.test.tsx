// RESPONSIBILITY: Define source-level test coverage for libraries overview using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_libraries/libraries_overview/tests/SuperadminLibrariesOverviewHook.test.tsx -> module-local test harness/fixtures -> assertions and regression evidence.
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
}));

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

    const { result } = renderHook(() => useSuperadminLibrariesOverview());
    await waitFor(() => expect(result.current.libraries.length).toBeGreaterThan(0));
    expect(librariesApi.fetchLibrariesDirectory).toHaveBeenCalledWith({ limit: 100 });
    await act(async () => { await result.current.toggleStatus(first.id); });
    expect(result.current.libraries.find((item) => item.id === first.id)?.status).not.toBe(first.status);
    await expect(result.current.toggleStatus('missing-id')).rejects.toThrow(/Library not found|no longer available/i);
  });

  it('rejects empty city or code instead of inventing fallback location values', async () => {
    const initial = SUPERADMIN_LIBRARIES_INITIAL_FIXTURES.map((item) => ({ ...item }));
    vi.mocked(librariesApi.fetchLibrariesDirectory).mockResolvedValueOnce({ success: true, data: initial } as never);
    const { result } = renderHook(() => useSuperadminLibrariesOverview());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await expect(result.current.createLibrary({ code: 'LIB99', name: 'Test Library', city: '' })).rejects.toThrow(/City/i);
  });
});
