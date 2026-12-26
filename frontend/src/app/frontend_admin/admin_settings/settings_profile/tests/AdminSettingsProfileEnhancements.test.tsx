import {
  ADMIN_SETTINGS_PROFILE_QUERY_KEYS,
  buildSettingsProfileScopeKey,
} from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.query_keys';
import { ADMIN_SETTINGS_PROFILE_ROUTES } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import { ADMIN_SETTINGS_PROFILE_HTTP_STATUS } from '@/app/frontend_admin/admin_settings/settings_profile/constants/admin_settings_profile.constants';
import ErrorBoundary from '@/app/frontend_admin/admin_settings/settings_profile/error';
import Loading from '@/app/frontend_admin/admin_settings/settings_profile/loading';
import en from '@/app/frontend_admin/admin_settings/settings_profile/locales/admin_settings_profile_en.json';
import {
  escapeAdminProfileCsvCell,
  resolveAdminSettingsProfileErrorMessage,
} from '@/app/frontend_admin/admin_settings/settings_profile/utils/resolveAdminSettingsProfileErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (en.ADMIN_PROFILE as Record<string, string>)[key] ?? key,
}));

describe('Admin Settings Profile Enhancements', () => {
  it('isolates query keys across role, libraryId, branchId, and userId for all views', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'all', userId: 'u-1' };
    const scopeB = { role: 'library_owner', libraryId: 'lib-2', branchId: 'all', userId: 'u-2' };

    expect(ADMIN_SETTINGS_PROFILE_QUERY_KEYS.detail(scopeA)).not.toEqual(
      ADMIN_SETTINGS_PROFILE_QUERY_KEYS.detail(scopeB),
    );
    expect(ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessions(scopeA)).not.toEqual(
      ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessions(scopeB),
    );
    expect(ADMIN_SETTINGS_PROFILE_QUERY_KEYS.history(scopeA)).not.toEqual(
      ADMIN_SETTINGS_PROFILE_QUERY_KEYS.history(scopeB),
    );
    expect(ADMIN_SETTINGS_PROFILE_QUERY_KEYS.subscription(scopeA)).not.toEqual(
      ADMIN_SETTINGS_PROFILE_QUERY_KEYS.subscription(scopeB),
    );
    expect(buildSettingsProfileScopeKey(scopeA)).toBe('admin|lib-1|all|u-1');
    expect(ADMIN_SETTINGS_PROFILE_ROUTES.ROOT).toBe('/admin/admin_settings/settings_profile');
    expect(ADMIN_SETTINGS_PROFILE_ROUTES.SECURITY).toBe('/admin/admin_settings/settings_security');
    expect(ADMIN_SETTINGS_PROFILE_ROUTES.DASHBOARD).toBe('/admin/admin_dashboard/dashboard_overview');
  });

  it('sanitizes unsafe internal errors and maps timeout and network errors safely', () => {
    const messages = {
      network: 'Network down',
      timeout: 'Timed out',
      generic: 'Safe fallback',
    };

    expect(
      resolveAdminSettingsProfileErrorMessage(
        new ApiResponseError('timeout', { statusCode: ADMIN_SETTINGS_PROFILE_HTTP_STATUS.REQUEST_TIMEOUT }),
        messages,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminSettingsProfileErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        messages,
      ),
    ).toBe('Network down');
    expect(
      resolveAdminSettingsProfileErrorMessage(
        new ApiResponseError('Postgres SQL exception traceback line 12'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsProfileErrorMessage(
        new ApiResponseError('PROFILE_DB_ERROR'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsProfileErrorMessage(
        new ApiResponseError('relation "admin_profile_settings" does not exist'),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsProfileErrorMessage(
        new ApiResponseError('Validation failed', {
          validationErrors: [{ field: 'contactEmail', message: 'ADMIN.PROFILE.INVALID' }],
        }),
        messages,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSettingsProfileErrorMessage(
        new ApiResponseError('Current password is incorrect'),
        messages,
      ),
    ).toBe('Current password is incorrect');
  });

  it('neutralizes CSV formula injection while preserving numbers and safe text', () => {
    expect(escapeAdminProfileCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(escapeAdminProfileCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(escapeAdminProfileCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(escapeAdminProfileCsvCell('-1250.50')).toBe('"-1250.50"');
    expect(escapeAdminProfileCsvCell(42)).toBe('"42"');
    expect(escapeAdminProfileCsvCell('Enterprise "Pro"')).toBe('"Enterprise ""Pro"""');
  });

  it('renders structural loading skeleton with accessible busy status', () => {
    render(<Loading />);
    const status = screen.getByRole('status', { name: en.ADMIN_PROFILE.ROUTE_LOADING });
    expect(status.getAttribute('aria-busy')).toBe('true');
  });

  it('renders localized route error boundary and triggers reset on retry', () => {
    const reset = vi.fn();
    render(<ErrorBoundary error={Object.assign(new Error('crash'), { digest: 'prof-1' })} reset={reset} />);

    expect(screen.getByRole('alert').textContent).toContain(en.ADMIN_PROFILE.ROUTE_ERROR_TITLE);
    fireEvent.click(screen.getByRole('button', { name: en.ADMIN_PROFILE.ROUTE_TRY_AGAIN }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(en.ADMIN_PROFILE.ERROR_NETWORK).toBeTruthy();
    expect(en.ADMIN_PROFILE.TOAST_SAVE_ERROR).toBeTruthy();
  });
});
