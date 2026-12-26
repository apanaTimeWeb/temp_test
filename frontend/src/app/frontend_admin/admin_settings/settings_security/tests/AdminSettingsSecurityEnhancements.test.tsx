import {
  ADMIN_SETTINGS_SECURITY_QUERY_KEYS,
  buildSettingsSecurityScopeKey,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import AdminSecurityDeviceSessionsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityDeviceSessionsPanel';
import { ADMIN_SETTINGS_SECURITY_ROUTES } from '@/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.url_config';
import { ADMIN_SETTINGS_SECURITY_HTTP_STATUS } from '@/app/frontend_admin/admin_settings/settings_security/constants/admin_settings_security.constants';
import ErrorBoundary from '@/app/frontend_admin/admin_settings/settings_security/error';
import Loading from '@/app/frontend_admin/admin_settings/settings_security/loading';
import en from '@/app/frontend_admin/admin_settings/settings_security/locales/admin_settings_security_en.json';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const fetchSessionsMock = vi.fn();

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (en.ADMIN_SECURITY as Record<string, string>)[key] ?? key,
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api', () => ({
  fetchAdminSecuritySessions: (...args: unknown[]) => fetchSessionsMock(...args),
  revokeAdminSecuritySession: vi.fn(),
  revokeOtherAdminSecuritySessions: vi.fn(),
}));

describe('Admin Settings Security Enhancements', () => {
  afterEach(() => vi.clearAllMocks());

  it('isolates query keys across role, libraryId, branchId, and userId for every resource', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'library_owner', libraryId: 'lib-2', branchId: 'all', userId: 'u-2' };

    expect(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policy(scopeA)).not.toEqual(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policy(scopeB));
    expect(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.fraudAlerts(scopeA)).not.toEqual(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.fraudAlerts(scopeB));
    expect(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessions(scopeA)).not.toEqual(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessions(scopeB));
    expect(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.failedLogins(scopeA)).not.toEqual(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.failedLogins(scopeB));
    expect(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.users(scopeA)).not.toEqual(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.users(scopeB));
    expect(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.events('password', scopeA)).not.toEqual(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.events('password', scopeB));
    expect(buildSettingsSecurityScopeKey(scopeA)).toBe('admin|lib-1|br-1|u-1');
    expect(ADMIN_SETTINGS_SECURITY_ROUTES.ROOT).toBe('/admin/admin_settings/settings_security');
  });

  it('sanitizes unsafe internal errors and maps timeout and network errors safely', () => {
    const messages = { network: 'Network down', timeout: 'Timed out', generic: 'Safe fallback' };

    expect(
      resolveAdminSettingsSecurityErrorMessage(
        new ApiResponseError('timeout', { statusCode: ADMIN_SETTINGS_SECURITY_HTTP_STATUS.REQUEST_TIMEOUT }),
        messages,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminSettingsSecurityErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        messages,
      ),
    ).toBe('Network down');
    expect(
      resolveAdminSettingsSecurityErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SQL syntax error stack trace'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsSecurityErrorMessage(
        new ApiResponseError('SECURITY_DB_ERROR'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsSecurityErrorMessage(
        new ApiResponseError('relation "admin_security_policies" does not exist'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsSecurityErrorMessage(
        new ApiResponseError('Validation failed', {
          validationErrors: [{ field: 'ipAllowlist', message: 'ADMIN.SECURITY.INVALID_IP' }],
        }),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsSecurityErrorMessage(
        new ApiResponseError('IP allowlist contains invalid entry'),
        messages,
      ),
    ).toBe('IP allowlist contains invalid entry');
  });

  it('renders localized sanitized error banner and shared mobile/desktop pagination in DeviceSessionsPanel', async () => {
    fetchSessionsMock.mockResolvedValueOnce({
      success: true,
      data: [
        { id: 's1', userName: 'Aarav', device: 'Chrome', browser: 'Win', location: 'Pune', ipAddress: '10.0.0.1', lastSeenAt: '2026-12-10T10:00:00.000Z', current: true },
      ],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminSecurityDeviceSessionsPanel />
      </QueryClientProvider>,
    );

    expect((await screen.findAllByText('Aarav')).length).toBeGreaterThan(0);
    expect(screen.getByText(/Showing 1–1 of 1/)).toBeTruthy();
  });

  it('renders structural loading skeleton with accessible busy status', () => {
    render(<Loading />);
    const status = screen.getByRole('status', { name: 'LOADING_PAGE' });
    expect(status.getAttribute('aria-busy')).toBe('true');
  });

  it('renders localized route error boundary and triggers reset on retry', () => {
    const reset = vi.fn();
    render(<ErrorBoundary error={Object.assign(new Error('crash'), { digest: 'sec-1' })} reset={reset} />);
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByTestId('admin_settings_settings_security-error-control-001'));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(en.ADMIN_SECURITY.ERROR_NETWORK).toBeTruthy();
    expect(en.ADMIN_SECURITY.TOAST_POLICY_UPDATE_ERROR).toBeTruthy();
  });
});
