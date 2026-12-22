// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { fireEvent,render,screen,waitFor } from '@testing-library/react';
import { beforeEach,describe,expect,it,vi } from 'vitest';
import { ManagerSettingsSecurityMain } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityMain';
import { ManagerSettingsSecurityHarness } from './harness/ManagerSettingsSecurityHarness';
import type { ManagerActiveSession, ManagerLoginHistoryEntry, ManagerProfileInfo } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';

const TEST_PROFILE: ManagerProfileInfo = {
  name: 'Rajesh Kumar',
  role: 'Library Branch Manager',
  email: 'rajesh.kumar@smartlibrary.in',
  phone: '+91 90000 00001',
  branchName: 'Central Library · Main Branch',
  branchCode: 'LIB-MAIN-01',
  accountCreated: '15 Jan 2025',
  lastPasswordChanged: '45 days ago',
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
      mfaRequired: false,
      twoFactor: {
        enabled: false,
        secretKey: 'JBSWY3DPEHPK3PXP',
        qrPayload: 'otpauth://totp/SmartLibrary:rajesh.kumar@smartlibrary.in?secret=JBSWY3DPEHPK3PXP&issuer=SmartLibrary',
        backupCodesRemaining: 8,
      },
      activeSessions: TEST_ACTIVE_SESSIONS,
      loginHistory: TEST_LOGIN_HISTORY,
    },
  })),
  updateManagerSecuritySettings: vi.fn(async () => ({ success: true, data: {} })),
  changeManagerPassword: vi.fn(async () => ({ success: true, data: { updated: true, mustChangePassword: false } })),
  revokeManagerSecuritySession: vi.fn(async (id: string) => ({ success: true, data: { revokedSessionId: id } })),
  revokeOtherManagerSecuritySessions: vi.fn(async () => ({ success: true, data: { revokedCount: 1 } })),
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('ManagerSettingsSecurityMain Integration Suite', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockImplementation(() => Promise.resolve()),
      },
    });
  });

  it('renders header, manager profile info, and security badges', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain />
      </ManagerSettingsSecurityHarness>
    );

    // Header info
    expect(await screen.findByText('Rajesh Kumar')).toBeInTheDocument();
    expect(screen.getByText('Library Branch Manager')).toBeInTheDocument();
    expect(screen.getByText(/Central Library · Main Branch/)).toBeInTheDocument();
    expect(screen.getByText('LIB-MAIN-01')).toBeInTheDocument();
    expect(screen.getByText('Security & Authentication')).toBeInTheDocument();
  });

  it('allows navigating between all 4 security tabs', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain />
      </ManagerSettingsSecurityHarness>
    );

    // Default tab is Password
    expect(screen.getByText('Change Password')).toBeInTheDocument();

    // Switch to 2FA Tab
    const twoFactorTab = screen.getByRole('button', { name: /Two-Factor \(2FA\)/ });
    fireEvent.click(twoFactorTab);
    expect(screen.getByText(/Two-Factor Authentication is/)).toBeInTheDocument();

    // Switch to Active Sessions Tab
    const sessionsTab = screen.getByRole('button', { name: /Active Sessions/ });
    fireEvent.click(sessionsTab);
    expect(screen.getByText(/Active Signed-In Devices/)).toBeInTheDocument();

    // Switch to Login History Tab
    const historyTab = screen.getByRole('button', { name: /Login Activity/ });
    fireEvent.click(historyTab);
    expect(screen.getByText('Recent Login Activity')).toBeInTheDocument();
  });

  it('validates password requirements and toggles visibility', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain initialTab="password" />
      </ManagerSettingsSecurityHarness>
    );

    const currentInput = screen.getByLabelText(/^Current Password/i);
    const newInput = screen.getByLabelText(/^New Password/i);
    const confirmInput = screen.getByLabelText(/^Confirm New Password/i);

    fireEvent.change(currentInput, { target: { value: 'OldPassword123!' } });
    fireEvent.change(newInput, { target: { value: 'Secret@2026' } });
    fireEvent.change(confirmInput, { target: { value: 'Secret@2026' } });

    // Checklist should recognize matches & requirements
    expect(screen.getByText('Passwords match')).toBeInTheDocument();
    expect(screen.getByText(/8\+ chars/)).toBeInTheDocument();

    // Toggle password visibility
    const showBtns = screen.getAllByRole('button', { name: /Show password/i });
    expect(showBtns.length).toBeGreaterThan(0);
    fireEvent.click(showBtns[0]);
    expect(currentInput).toHaveAttribute('type', 'text');
  });

  it('handles 2FA setup initiation, QR rendering, secret copy, and verification', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain initialTab="2fa" />
      </ManagerSettingsSecurityHarness>
    );

    // Initially 2FA is OFF
    expect(screen.getByText('Two-Factor Authentication is OFF')).toBeInTheDocument();

    // Click Enable 2FA Now
    const enableBtn = screen.getByRole('button', { name: /Enable 2FA Now/i });
    fireEvent.click(enableBtn);

    // Setup wizard shows QR and secret key
    expect(screen.getByText(/Scan with/i)).toBeInTheDocument();
    expect(screen.getByText(/Or enter Secret Key manually/i)).toBeInTheDocument();

    // Copy secret key
    const copyKeyBtn = screen.getByRole('button', { name: /Copy Secret Key/i });
    fireEvent.click(copyKeyBtn);
    expect(navigator.clipboard.writeText).toHaveBeenCalled();

    // Enter valid 6-digit TOTP code
    const codeInput = screen.getByLabelText(/Enter 6-digit Code/i);
    fireEvent.change(codeInput, { target: { value: '654321' } });

    // Submit verification
    const verifyBtn = screen.getByRole('button', { name: /Verify and Enable 2FA/i });
    fireEvent.click(verifyBtn);

    // Should now be enabled!
    await waitFor(() => {
      expect(screen.getByText('Two-Factor Authentication is ON')).toBeInTheDocument();
      expect(screen.getByText(/Emergency Backup Codes/i)).toBeInTheDocument();
    });
  });

  it('renders active sessions, allows revoking a single remote session, and bulk logout', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain initialTab="sessions" />
      </ManagerSettingsSecurityHarness>
    );

    // Should render the devices after async load
    expect(await screen.findByText(/Dell OptiPlex 7090/)).toBeInTheDocument();
    expect(screen.getByText(/Samsung Galaxy S23/)).toBeInTheDocument();
    expect(screen.getByText(/Apple MacBook Air M2/)).toBeInTheDocument();

    // Current device badge
    expect(screen.getByText(/Current Device/i)).toBeInTheDocument();

    // Revoke Samsung mobile session
    const revokeButtons = screen.getAllByRole('button', { name: /Revoke Session/i });
    expect(revokeButtons.length).toBe(2);

    fireEvent.click(revokeButtons[0]);
    await waitFor(() => {
      expect(screen.queryByText(/Samsung Galaxy S23/)).not.toBeInTheDocument();
    });

    // Test Bulk "Log Out All Other Devices"
    const logoutAllBtn = screen.getByRole('button', { name: /Log Out All Other Devices/i });
    fireEvent.click(logoutAllBtn);

    // Modal appears
    expect(screen.getByText('Log out all other devices?')).toBeInTheDocument();
    const confirmLogoutAll = screen.getByRole('button', { name: /Yes, Terminate Other Sessions/i });
    fireEvent.click(confirmLogoutAll);

    // Only current Dell desktop session remains
    await waitFor(() => {
      expect(screen.getByText(/Dell OptiPlex 7090/)).toBeInTheDocument();
      expect(screen.queryByText(/Apple MacBook Air M2/)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Log Out All Other Devices/i })).not.toBeInTheDocument();
    });
  });

  it('filters login history entries by status', async () => {
    render(
      <ManagerSettingsSecurityHarness>
        <ManagerSettingsSecurityMain initialTab="history" />
      </ManagerSettingsSecurityHarness>
    );

    // Initially all 5 logs shown after async load
    expect(screen.getByText('Recent Login Activity')).toBeInTheDocument();
    expect((await screen.findAllByText('Unknown Linux Box')).length).toBeGreaterThan(0);

    // Filter to Failed attempts
    const failedFilterBtn = screen.getByRole('button', { name: /Blocked \/ Failed/i });
    fireEvent.click(failedFilterBtn);

    // Only 1 failed attempt is displayed
    expect(screen.getAllByText('Unknown Linux Box').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Invalid Password Attempt \(Blocked\)/).length).toBeGreaterThan(0);
    expect(screen.queryByText('MacBook Air M2')).not.toBeInTheDocument();

    // Filter to Successful attempts
    const successFilterBtn = screen.getByRole('button', { name: /^Success \(/i });
    fireEvent.click(successFilterBtn);
    expect(screen.getAllByText('MacBook Air M2').length).toBeGreaterThan(0);
    expect(screen.queryByText('Unknown Linux Box')).not.toBeInTheDocument();
  });
});
