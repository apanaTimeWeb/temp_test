import {
  ADMIN_SETTINGS_BRANCHES_QUERY_KEYS,
  buildSettingsBranchesScopeKey,
} from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.query_keys';
import AdminSettingsBranchesMain from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesMain';
import { ADMIN_SETTINGS_BRANCHES_ROUTES } from '@/app/frontend_admin/admin_settings/settings_branches/config/admin_settings_branches.url_config';
import { ADMIN_SETTINGS_BRANCHES_HTTP_STATUS } from '@/app/frontend_admin/admin_settings/settings_branches/constants/admin_settings_branches.constants';
import ErrorBoundary from '@/app/frontend_admin/admin_settings/settings_branches/error';
import Loading from '@/app/frontend_admin/admin_settings/settings_branches/loading';
import en from '@/app/frontend_admin/admin_settings/settings_branches/locales/admin_settings_branches_en.json';
import { resolveAdminSettingsBranchesErrorMessage } from '@/app/frontend_admin/admin_settings/settings_branches/utils/resolveAdminSettingsBranchesErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (en.ADMIN_BRANCHES as Record<string, string>)[key] ?? key,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api', () => ({
  fetchAdminSettingsBranchesEnvelope: (...args: unknown[]) => fetchMock(...args),
  fetchAdminSettingsBranchQuotaEnvelope: vi.fn(async () => ({ success: true, data: null, message: 'OK' })),
  fetchAdminSettingsBranchManagerOptionsEnvelope: vi.fn(async () => ({ success: true, data: [], message: 'OK' })),
  createAdminSettingsBranchEnvelope: vi.fn(),
  upsertAdminSettingsBranchEnvelope: vi.fn(),
}));

describe('Admin Settings Branches Enhancements', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('isolates query keys and scope keys across role, libraryId, branchId, and userId', () => {
    const keyA = ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.list({
      role: 'admin',
      libraryId: 'lib-1',
      branchId: 'all',
      userId: 'user-1',
    });
    const keyB = ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.list({
      role: 'library_owner',
      libraryId: 'lib-1',
      branchId: 'all',
      userId: 'user-2',
    });

    expect(keyA).not.toEqual(keyB);
    expect(buildSettingsBranchesScopeKey({ role: 'admin', libraryId: 'lib-1', branchId: 'all', userId: 'user-1' })).toBe(
      'admin|lib-1|all|user-1',
    );
    expect(ADMIN_SETTINGS_BRANCHES_ROUTES.ROOT).toBe('/admin/admin_settings/settings_branches');
  });

  it('sanitizes unsafe internal errors and maps timeout and network errors safely', () => {
    const messages = {
      network: 'Network down',
      timeout: 'Timed out',
      generic: 'Safe fallback',
    };

    expect(
      resolveAdminSettingsBranchesErrorMessage(
        new ApiResponseError('Request timeout', { statusCode: ADMIN_SETTINGS_BRANCHES_HTTP_STATUS.REQUEST_TIMEOUT }),
        messages,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminSettingsBranchesErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        messages,
      ),
    ).toBe('Network down');
    expect(
      resolveAdminSettingsBranchesErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SQL syntax near WHERE'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsBranchesErrorMessage(
        new ApiResponseError('BRANCH_DB_ERROR'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsBranchesErrorMessage(
        new ApiResponseError('relation "admin_branch_settings" does not exist'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsBranchesErrorMessage(
        new ApiResponseError('Validation failed', {
          validationErrors: [{ field: 'email', message: 'ADMIN.BRANCH.INVALID_EMAIL' }],
        }),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsBranchesErrorMessage(
        new ApiResponseError('Branch capacity must be at least 1'),
        messages,
      ),
    ).toBe('Branch capacity must be at least 1');
  });

  it('renders localized sanitized error banner and retries when load fails', async () => {
    fetchMock
      .mockRejectedValueOnce(new ApiResponseError('Internal postgres exception stack trace'))
      .mockResolvedValueOnce({ success: true, data: [], message: 'OK' });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminSettingsBranchesMain />
      </QueryClientProvider>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).not.toMatch(/postgres|stack/i);
    expect(alert.textContent).toContain(en.ADMIN_BRANCHES.ROUTE_ERROR_TITLE);

    fireEvent.click(screen.getByRole('button', { name: en.ADMIN_BRANCHES.RETRY }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  it('renders structural loading skeleton with accessible busy status', () => {
    render(<Loading />);
    const status = screen.getByRole('status', { name: en.ADMIN_BRANCHES.LOADING });
    expect(status.getAttribute('aria-busy')).toBe('true');
  });

  it('renders localized route error boundary and calls reset on retry', () => {
    const reset = vi.fn();
    render(<ErrorBoundary error={Object.assign(new Error('boom'), { digest: 'd-1' })} reset={reset} />);

    expect(screen.getByRole('alert').textContent).toContain(en.ADMIN_BRANCHES.ROUTE_ERROR_TITLE);
    fireEvent.click(screen.getByRole('button', { name: en.ADMIN_BRANCHES.ROUTE_ERROR_RETRY }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(en.ADMIN_BRANCHES.TOAST_BRANCH_UPDATED).toContain('{name}');
  });
});
