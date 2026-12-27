// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as securityApi from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { ManagerSettingsSecurityMain } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityMain';
import { ManagerSettingsSecurityHarness } from '@/app/frontend_manager/manager_settings/settings_security/tests/harness/ManagerSettingsSecurityHarness';
import messagesHi from '@/app/frontend_manager/manager_settings/settings_security/locales/manager_settings_security_domain_hi.json';
import type { ManagerActiveSession, ManagerLoginHistoryEntry, ManagerProfileInfo } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';

const TEST_PROFILE: ManagerProfileInfo = {
  name: 'Rajesh Kumar',
  role: 'Library Branch Manager',
  email: 'rajesh.kumar@smartlibrary.in',
  phone: '+91 90000 00001',
  branchName: 'Central Library · Main Branch',
  branchCode: 'LIB-MAIN-01',
  accountCreated: '15 Jan 2025',
  lastPasswordChanged: '10 Nov 2026',
};

const TEST_ACTIVE_SESSIONS: ManagerActiveSession[] = [
  { id: 'session-win-current', device: 'Dell OptiPlex 7090 (Manager Desk)', browser: 'Chrome 130.0', os: 'Windows 11 Pro', ip: '103.21.58.12', location: 'Patna, Bihar, India', lastActive: 'Active now', isCurrent: true, deviceType: 'desktop' },
  { id: 'session-android-mobile', device: 'Samsung Galaxy S23 (Manager App)', browser: 'Library OS Mobile v2.4', os: 'Android 14', ip: '152.57.19.44', location: 'Patna, Bihar, India', lastActive: '32 minutes ago', isCurrent: false, deviceType: 'mobile' },
  { id: 'session-mac-laptop', device: 'Apple MacBook Air M2 (Home Office)', browser: 'Safari 18.1', os: 'macOS Sonoma', ip: '103.21.58.14', location: 'Patna, Bihar, India', lastActive: 'Yesterday at 9:15 PM', isCurrent: false, deviceType: 'desktop' },
];

const TEST_LOGIN_HISTORY: ManagerLoginHistoryEntry[] = [
  { id: 'log-01', timestamp: '17 Nov 2026, 09:30 AM', ip: '103.21.58.12', device: 'Dell OptiPlex 7090', browser: 'Chrome 130', location: 'Patna, Bihar', status: 'success' },
  { id: 'log-03', timestamp: '15 Nov 2026, 11:20 PM', ip: '185.220.101.5', device: 'Unknown Linux Box', browser: 'Firefox 115', location: 'Frankfurt, Germany', status: 'failed', failureReason: 'Invalid Password Attempt (Blocked)' },
  { id: 'log-04', timestamp: '15 Nov 2026, 10:10 AM', ip: '103.21.58.14', device: 'MacBook Air M2', browser: 'Safari 18', location: 'Patna, Bihar', status: 'success' },
];

vi.mock('@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api', () => ({
  fetchManagerSecuritySettings: vi.fn(async () => ({
    success: true,
    data: {
      profile: TEST_PROFILE,
      mfaRequired: true,
      twoFactor: { enabled: false, secretKey: '', qrPayload: '', backupCodesRemaining: 0 },
      activeSessions: TEST_ACTIVE_SESSIONS,
      loginHistory: TEST_LOGIN_HISTORY,
      loginHistoryTotal: 3,
    },
  })),
  setupManagerMfa: vi.fn(async () => ({
    success: true,
    data: {
      secretKey: 'JBSWY3DPEHPK3PXP',
      qrPayload: 'otpauth://totp/SmartLibrary:rajesh.kumar@smartlibrary.in?secret=JBSWY3DPEHPK3PXP&issuer=SmartLibrary',
    },
  })),
  verifyManagerMfa: vi.fn(async () => ({ success: true, data: { enabled: true } })),
  disableManagerMfa: vi.fn(async () => ({ success: true, data: { enabled: false } })),
  updateManagerSecuritySettings: vi.fn(async () => ({ success: true, data: {} })),
  changeManagerPassword: vi.fn(async () => ({ success: true, data: { updated: true, mustChangePassword: false } })),
  revokeManagerSecuritySession: vi.fn(async (id: string) => ({ success: true, data: { revokedSessionId: id } })),
  revokeOtherManagerSecuritySessions: vi.fn(async () => ({ success: true, data: { revokedCount: 1 } })),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

describe('ManagerSettingsSecurityMain Integration Suite', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it('renders single h1 landmark, separate org policy badge, and manager profile info', async () => {
    const { container } = render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain />
      </ManagerSettingsSecurityHarness>,
    );
    expect(await screen.findByText('Rajesh Kumar')).toBeInTheDocument();
    expect(container.querySelectorAll('h1').length).toBe(1);
    expect(screen.getByText('2FA Required by Policy')).toBeInTheDocument();
    expect(screen.getByText('2FA Off')).toBeInTheDocument();
  });

  it('navigates across all 4 localized security tabs', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain />
      </ManagerSettingsSecurityHarness>,
    );
    expect(await screen.findByTestId('manager_settings_security-password-form')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('manager_settings_security-tab-2fa'));
    expect(screen.getByTestId('manager_settings_security-2fa-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('manager_settings_security-tab-sessions'));
    expect(screen.getByTestId('manager_settings_security-sessions-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('manager_settings_security-tab-history'));
    expect(screen.getByTestId('manager_settings_security-history-panel')).toBeInTheDocument();
  });

  it('starts 2-step MFA setup with dark-mode white QR background, copies secret, and verifies TOTP', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain initialTab="2fa" />
      </ManagerSettingsSecurityHarness>,
    );
    fireEvent.click(await screen.findByTestId('manager_settings_security-btn-enable-2fa'));
    const qrSvg = await screen.findByTestId('manager_settings_security-2fa-qr');
    expect(qrSvg.querySelector('rect.fill-white')).not.toBeNull();

    fireEvent.click(screen.getByTestId('manager_settings_security-btn-copy-secret'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('JBSWY3DPEHPK3PXP');
    });

    fireEvent.change(screen.getByTestId('manager_settings_security-input-totp'), { target: { value: '654321' } });
    fireEvent.click(screen.getByTestId('manager_settings_security-btn-verify-2fa'));
    await waitFor(() => {
      expect(screen.getByText('Two-Factor Authentication is ACTIVE')).toBeInTheDocument();
    });
  });

  it('requires confirm modal before revoking a single remote session and supports bulk logout', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain initialTab="sessions" />
      </ManagerSettingsSecurityHarness>,
    );
    expect(await screen.findByText(/Dell OptiPlex 7090/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('manager_settings_security-btn-revoke-session-android-mobile'));
    expect(screen.getByTestId('manager_settings_security-revoke-single-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('manager_settings_security-btn-confirm-revoke-single'));
    await waitFor(() => {
      expect(screen.queryByText(/Samsung Galaxy S23/)).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('manager_settings_security-btn-logout-others'));
    fireEvent.click(screen.getByTestId('manager_settings_security-btn-confirm-logout-all'));
    await waitFor(() => {
      expect(screen.queryByText(/Apple MacBook Air M2/)).not.toBeInTheDocument();
    });
  });

  it('renders Hindi locale cleanly without raw English title', async () => {
    render(
      <ManagerSettingsSecurityHarness locale="hi" messages={messagesHi}>
        <ManagerSettingsSecurityMain />
      </ManagerSettingsSecurityHarness>,
    );
    expect(await screen.findByText('सुरक्षा एवं प्रमाणीकरण')).toBeInTheDocument();
  });

  it('renders organization security policy & recent alerts card and enforces live passwordPolicy dynamically', async () => {
    vi.mocked(securityApi.fetchManagerSecuritySettings).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-sec-policy',
      data: {
        profile: TEST_PROFILE,
        mfaRequired: true,
        policy: {
          mfaRequired: true,
          sessionTimeoutMinutes: 45,
          maxFailedAttempts: 4,
          ipAllowlist: ['203.0.113.0/24'],
        },
        passwordPolicy: {
          minLength: 10,
          requireUpper: true,
          requireLower: true,
          requireNumbers: false,
          requireSymbol: false,
          expiryDays: 60,
        },
        recentAlerts: [
          {
            id: 'alert-1',
            branchId: 'br-1',
            severity: 'HIGH',
            entityType: 'user_login_attempts',
            actionTitle: 'Repeated Failed Logins',
            targetEntity: 'manager@smartlibrary.in',
            managerName: 'Rajesh Kumar',
            ipAddress: '198.51.100.4',
            createdAt: '2026-12-20 10:15:00',
          },
        ],
        twoFactor: { enabled: false, secretKey: '', qrPayload: '', backupCodesRemaining: 0 },
        activeSessions: TEST_ACTIVE_SESSIONS,
        loginHistory: TEST_LOGIN_HISTORY,
        loginHistoryTotal: 3,
      },
    });

    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain />
      </ManagerSettingsSecurityHarness>,
    );

    expect(await screen.findByTestId('manager_settings_security-policy-alerts-card')).toBeInTheDocument();
    expect(screen.getByTestId('manager_settings_security-policy-timeout')).toHaveTextContent('45 minutes');
    expect(screen.getByTestId('manager_settings_security-policy-max-failed')).toHaveTextContent('4 attempts');
    expect(screen.getByTestId('manager_settings_security-policy-allowlist')).toHaveTextContent('203.0.113.0/24');
    expect(screen.getByText('Repeated Failed Logins')).toBeInTheDocument();

    const rulesBox = screen.getByTestId('manager_settings_security-password-rules');
    expect(rulesBox).toHaveTextContent('At least 10 characters');
    expect(rulesBox).not.toHaveTextContent('At least one number');
    expect(rulesBox).not.toHaveTextContent('At least one special character');

    // 9-char password fails dynamic minLength=10
    fireEvent.change(screen.getByTestId('manager_settings_security-input-current-password'), { target: { value: 'OldPass1!' } });
    fireEvent.change(screen.getByTestId('manager_settings_security-input-new-password'), { target: { value: 'Abcdefghi' } });
    fireEvent.change(screen.getByTestId('manager_settings_security-input-confirm-password'), { target: { value: 'Abcdefghi' } });
    fireEvent.click(screen.getByTestId('manager_settings_security-btn-update-password'));
    expect(await screen.findByText('Password must be at least 10 characters long')).toBeInTheDocument();
    expect(securityApi.changeManagerPassword).not.toHaveBeenCalled();

    // 10-char letters-only password passes when requireNumbers=false & requireSymbol=false
    fireEvent.change(screen.getByTestId('manager_settings_security-input-new-password'), { target: { value: 'Abcdefghij' } });
    fireEvent.change(screen.getByTestId('manager_settings_security-input-confirm-password'), { target: { value: 'Abcdefghij' } });
    fireEvent.click(screen.getByTestId('manager_settings_security-btn-update-password'));
    await waitFor(() => {
      expect(securityApi.changeManagerPassword).toHaveBeenCalledTimes(1);
    });
  });
});
