import {
  ADMIN_SETTINGS_SUPPORT_QUERY_KEYS,
  buildSettingsSupportScopeKey,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.query_keys';
import AdminSettingsSupportAnnouncementsPanel from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportAnnouncementsPanel';
import { ADMIN_SETTINGS_SUPPORT_ROUTES } from '@/app/frontend_admin/admin_settings/settings_support/config/admin_settings_support.url_config';
import { ADMIN_SETTINGS_SUPPORT_HTTP_STATUS } from '@/app/frontend_admin/admin_settings/settings_support/constants/admin_settings_support.constants';
import ErrorBoundary from '@/app/frontend_admin/admin_settings/settings_support/error';
import Loading from '@/app/frontend_admin/admin_settings/settings_support/loading';
import en from '@/app/frontend_admin/admin_settings/settings_support/locales/admin_settings_support_en.json';
import { resolveAdminSettingsSupportErrorMessage } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const fetchAnnouncementsMock = vi.fn();

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (en.ADMIN_SUPPORT as Record<string, string>)[key] ?? key,
}));

vi.mock('@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api', () => ({
  fetchAdminSupportAnnouncements: (...args: unknown[]) => fetchAnnouncementsMock(...args),
}));

describe('Admin Settings Support Enhancements', () => {
  afterEach(() => vi.clearAllMocks());

  it('isolates query keys across role, libraryId, branchId, and userId for list, detail, and announcements', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'library_owner', libraryId: 'lib-2', branchId: 'all', userId: 'u-2' };

    expect(ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.list(scopeA)).not.toEqual(ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.list(scopeB));
    expect(ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.detail('t-1', scopeA)).not.toEqual(ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.detail('t-1', scopeB));
    expect(ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.announcements(scopeA)).not.toEqual(ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.announcements(scopeB));
    expect(buildSettingsSupportScopeKey(scopeA)).toBe('admin|lib-1|br-1|u-1');
    expect(ADMIN_SETTINGS_SUPPORT_ROUTES.ROOT).toBe('/admin/admin_settings/settings_support');
  });

  it('sanitizes unsafe internal errors and maps timeout and network errors safely', () => {
    const messages = { network: 'Network down', timeout: 'Timed out', generic: 'Safe fallback' };

    expect(resolveAdminSettingsSupportErrorMessage(new ApiResponseError('timeout', { statusCode: ADMIN_SETTINGS_SUPPORT_HTTP_STATUS.REQUEST_TIMEOUT }), messages)).toBe('Timed out');
    expect(resolveAdminSettingsSupportErrorMessage(new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }), messages)).toBe('Network down');
    expect(resolveAdminSettingsSupportErrorMessage(new ApiResponseError('Postgres SQL syntax stack trace'), messages)).toBe('Safe fallback');
    expect(resolveAdminSettingsSupportErrorMessage(new ApiResponseError('SUPPORT_DB_ERROR'), messages)).toBe('Safe fallback');
    expect(resolveAdminSettingsSupportErrorMessage(new ApiResponseError('relation "admin_support_tickets" does not exist'), messages)).toBe('Safe fallback');
    expect(
      resolveAdminSettingsSupportErrorMessage(
        new ApiResponseError('Validation failed', {
          validationErrors: [{ field: 'subject', message: 'ADMIN.SUPPORT.INVALID' }],
        }),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(resolveAdminSettingsSupportErrorMessage(new ApiResponseError('Ticket subject is required'), messages)).toBe('Ticket subject is required');
  });

  it('renders localized sanitized error banner and retries in AnnouncementsPanel', async () => {
    fetchAnnouncementsMock
      .mockRejectedValueOnce(new ApiResponseError('Internal postgres exception stack trace'))
      .mockResolvedValueOnce({ success: true, data: [], message: 'OK' });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminSettingsSupportAnnouncementsPanel />
      </QueryClientProvider>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).not.toMatch(/postgres|stack/i);
    expect(alert.textContent).toContain(en.ADMIN_SUPPORT.LOAD_ANNOUNCEMENTS_ERROR);

    fireEvent.click(screen.getByRole('button', { name: en.ADMIN_SUPPORT.RETRY }));
    await waitFor(() => expect(fetchAnnouncementsMock).toHaveBeenCalledTimes(2));
  });

  it('renders structural loading skeleton with accessible busy status', () => {
    render(<Loading />);
    const status = screen.getByRole('status', { name: 'LOADING_PAGE' });
    expect(status.getAttribute('aria-busy')).toBe('true');
  });

  it('renders localized route error boundary and triggers reset on retry', () => {
    const reset = vi.fn();
    render(<ErrorBoundary error={Object.assign(new Error('crash'), { digest: 'sup-1' })} reset={reset} />);
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByTestId('admin_settings_settings_support-error-control-001'));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(en.ADMIN_SUPPORT.ERROR_NETWORK).toBeTruthy();
    expect(en.ADMIN_SUPPORT.ERROR_TIMEOUT).toBeTruthy();
  });
});
