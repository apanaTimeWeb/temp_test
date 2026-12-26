import AdminSettingsSecurityMfaPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityMfaPanel';
import {
  disableAdminSecurityMfa,
  fetchAdminSecurityMfaStatus,
  setupAdminSecurityMfa,
  verifyAdminSecurityMfa,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security_mfa.api';
import enMessages from '@/app/frontend_admin/admin_settings/settings_security/locales/admin_settings_security_en.json';
import { toast } from '@/lib/toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security_mfa.api', () => ({
  fetchAdminSecurityMfaStatus: vi.fn(),
  setupAdminSecurityMfa: vi.fn(),
  verifyAdminSecurityMfa: vi.fn(),
  disableAdminSecurityMfa: vi.fn(),
}));

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSettingsSecurityMfaPanel />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('AdminSettingsSecurityMfaPanel', () => {
  const writeTextMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });
  });

  afterEach(() => {
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('shows server key not configured banner and hides setup CTA when keyConfigured is false', async () => {
    vi.mocked(fetchAdminSecurityMfaStatus).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-mfa-1',
      data: { enabled: false, enrolledAt: null, keyConfigured: false },
    });

    renderPanel();

    expect(await screen.findByTestId('admin_security-mfa-key-missing-banner')).toBeTruthy();
    expect(screen.getByTestId('admin_security-mfa-status-badge').textContent).toBe('Key not configured');
    expect(screen.queryByTestId('admin_security-mfa-setup-btn')).toBeNull();
  });

  it('completes setup -> copy -> inline validation -> verify & enable and clears secrets', async () => {
    vi.mocked(fetchAdminSecurityMfaStatus)
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-mfa-2',
        data: { enabled: false, enrolledAt: null, keyConfigured: true },
      })
      .mockResolvedValue({
        success: true,
        message: 'OK',
        requestId: 'req-mfa-3',
        data: { enabled: true, enrolledAt: '2026-12-25T10:00:00.000Z', keyConfigured: true },
      });
    vi.mocked(setupAdminSecurityMfa).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-mfa-setup',
      data: {
        otpauthUri: 'otpauth://totp/SmartLib:admin@example.com?secret=JBSWY3DPEHPK3PXP',
        secretMasked: 'JBSW••••3PXP',
        manualEntryKey: 'JBSWY3DPEHPK3PXP',
      },
    });
    vi.mocked(verifyAdminSecurityMfa).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-mfa-verify',
      data: { enabled: true, enrolledAt: '2026-12-25T10:00:00.000Z', keyConfigured: true },
    });
    writeTextMock.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));

    renderPanel();

    const setupBtn = await screen.findByTestId('admin_security-mfa-setup-btn');
    fireEvent.click(setupBtn);

    expect((await screen.findByTestId('admin_security-mfa-manual-key')).textContent).toBe('JBSWY3DPEHPK3PXP');
    expect(vi.mocked(setupAdminSecurityMfa)).toHaveBeenCalledWith(expect.stringMatching(UUID_V4_RE));

    fireEvent.click(screen.getByTestId('admin_security-mfa-copy-key-btn'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Copied to clipboard', { id: 'admin-security-mfa-copy-key' });
    });

    fireEvent.click(screen.getByTestId('admin_security-mfa-copy-uri-btn'));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Could not copy to clipboard. Copy the value manually.',
        { id: 'admin-security-mfa-copy-uri-error' },
      );
    });

    fireEvent.change(screen.getByTestId('admin_security-mfa-verify-input'), { target: { value: '12a3' } });
    fireEvent.click(screen.getByTestId('admin_security-mfa-verify-btn'));
    expect(screen.getByRole('alert').textContent).toBe('Enter a valid 6-digit numeric code.');
    expect(verifyAdminSecurityMfa).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId('admin_security-mfa-verify-input'), { target: { value: '123456' } });
    fireEvent.click(screen.getByTestId('admin_security-mfa-verify-btn'));

    await waitFor(() => {
      expect(verifyAdminSecurityMfa).toHaveBeenCalledWith('123456', expect.stringMatching(UUID_V4_RE));
    });
    await waitFor(() => {
      expect(screen.queryByTestId('admin_security-mfa-manual-key')).toBeNull();
      expect(screen.getByTestId('admin_security-mfa-status-badge').textContent).toBe('Enabled');
    });
  });

  it('clears manualEntryKey and otpauthUri when setup is cancelled', async () => {
    vi.mocked(fetchAdminSecurityMfaStatus).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-mfa-4',
      data: { enabled: false, enrolledAt: null, keyConfigured: true },
    });
    vi.mocked(setupAdminSecurityMfa).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-mfa-setup-cancel',
      data: {
        otpauthUri: 'otpauth://totp/SmartLib:admin@example.com?secret=CANCELSECRET1234',
        secretMasked: 'CANC••••1234',
        manualEntryKey: 'CANCELSECRET1234',
      },
    });

    renderPanel();
    fireEvent.click(await screen.findByTestId('admin_security-mfa-setup-btn'));
    expect(await screen.findByTestId('admin_security-mfa-manual-key')).toBeTruthy();

    fireEvent.click(screen.getByTestId('admin_security-mfa-cancel-btn'));
    expect(screen.queryByTestId('admin_security-mfa-manual-key')).toBeNull();
    expect(screen.queryByTestId('admin_security-mfa-otpauth-uri')).toBeNull();
  });

  it('disables MFA with a valid 6-digit code and refreshes status', async () => {
    vi.mocked(fetchAdminSecurityMfaStatus)
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-mfa-5',
        data: { enabled: true, enrolledAt: '2026-12-20T09:30:00.000Z', keyConfigured: true },
      })
      .mockResolvedValue({
        success: true,
        message: 'OK',
        requestId: 'req-mfa-6',
        data: { enabled: false, enrolledAt: null, keyConfigured: true },
      });
    vi.mocked(disableAdminSecurityMfa).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-mfa-disable',
      data: { enabled: false, enrolledAt: null, keyConfigured: true },
    });

    renderPanel();

    expect(await screen.findByTestId('admin_security-mfa-disable-section')).toBeTruthy();
    fireEvent.click(screen.getByTestId('admin_security-mfa-disable-btn'));
    expect(screen.getByRole('alert').textContent).toBe('Enter a valid 6-digit numeric code.');
    expect(disableAdminSecurityMfa).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId('admin_security-mfa-disable-input'), { target: { value: '654321' } });
    fireEvent.click(screen.getByTestId('admin_security-mfa-disable-btn'));

    await waitFor(() => {
      expect(disableAdminSecurityMfa).toHaveBeenCalledWith('654321', expect.stringMatching(UUID_V4_RE));
    });
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Two-factor authentication disabled', { id: 'admin-security-mfa-disabled' });
      expect(screen.getByTestId('admin_security-mfa-status-badge').textContent).toBe('Disabled');
    });
  });
});
