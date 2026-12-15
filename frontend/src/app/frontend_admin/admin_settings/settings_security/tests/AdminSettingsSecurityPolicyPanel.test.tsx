import AdminSettingsSecurityPolicyPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityPolicyPanel';
import {
  fetchAdminSecurityPolicy,
  upsertAdminSecurityPolicy,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import adminShellEn from '@/app/frontend_admin/admin_navigation/navigation_shell/locales/admin_shell_en.json';
import enMessages from '@/app/frontend_admin/admin_settings/settings_security/locales/admin_settings_security_en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api', () => ({
  fetchAdminSecurityPolicy: vi.fn(),
  upsertAdminSecurityPolicy: vi.fn(),
}));

describe('AdminSettingsSecurityPolicyPanel', () => {
  it('displays loaded IP allowlist and persists policy edits including deduplicated ipAllowlist', async () => {
    vi.mocked(fetchAdminSecurityPolicy).mockResolvedValue({
      success: true,
      message: 'OK',
      requestId: 'req-p1',
      data: {
        id: 'pol-1',
        libraryId: 'lib-1',
        mfaRequired: false,
        sessionTimeoutMinutes: 60,
        maxFailedAttempts: 5,
        ipAllowlist: ['203.0.113.10'],
        updatedAt: '2026-12-15T10:00:00.000Z',
      },
    });
    vi.mocked(upsertAdminSecurityPolicy).mockResolvedValue({
      success: true,
      message: 'OK',
      requestId: 'req-p2',
      data: {
        id: 'pol-1',
        libraryId: 'lib-1',
        mfaRequired: true,
        sessionTimeoutMinutes: 45,
        maxFailedAttempts: 3,
        ipAllowlist: ['203.0.113.10', '198.51.100.0/24'],
        updatedAt: '2026-12-15T10:05:00.000Z',
      },
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <NextIntlClientProvider locale="en" messages={{ ...enMessages, ...adminShellEn }}>
          <AdminSettingsSecurityPolicyPanel />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin_security-AdminSettingsSecurityMain-state-ip-allowlist').textContent).toBe('203.0.113.10');
    });

    fireEvent.click(screen.getByTestId('admin_security-AdminSettingsSecurityMain-control-open-policy-editor'));

    fireEvent.change(screen.getByLabelText(/Max Failed Login Attempts/i), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText(/Idle Session Timeout/i), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.change(screen.getByLabelText(/IP Allowlist/i), { target: { value: '203.0.113.10, 198.51.100.0/24, 203.0.113.10' } });

    fireEvent.click(screen.getByTestId('admin_security-policy-save-btn'));

    await waitFor(() => {
      expect(vi.mocked(upsertAdminSecurityPolicy)).toHaveBeenCalledWith(
        {
          maxFailedAttempts: 3,
          sessionTimeoutMinutes: 45,
          mfaRequired: true,
          ipAllowlist: ['203.0.113.10', '198.51.100.0/24'],
        },
        expect.any(String),
      );
    });
  });
});
