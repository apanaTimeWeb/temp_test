import '@testing-library/jest-dom/vitest';
import { ManagerSettingsBranchInfoMain } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/ManagerSettingsBranchInfoMain';
import messagesHi from '@/app/frontend_manager/manager_settings/settings_branch_info/locales/manager_settings_branch_info_domain_hi.json';
import { MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS } from '@/app/frontend_manager/manager_settings/settings_branch_info/mocks/scenarios/manager_settings_branch_info.scenarios';
import { ManagerSettingsBranchInfoHarness } from '@/app/frontend_manager/manager_settings/settings_branch_info/tests/harness/ManagerSettingsBranchInfoHarness';
import * as apiModule from '@/lib/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ManagerSettingsBranchInfoPage Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiFetch.mockResolvedValue({
      success: true,
      requestId: 'req_page_test',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS.branchInfo,
    });
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  const renderComponent = () =>
    render(
      <ManagerSettingsBranchInfoHarness>
        <ManagerSettingsBranchInfoMain />
      </ManagerSettingsBranchInfoHarness>,
    );

  it('renders branch information header, student wifi card, and white QR background rect for dark mode', async () => {
    renderComponent();

    expect(await screen.findByTestId('manager_settings_branch_info-page')).toBeInTheDocument();
    expect(screen.getByText('Branch Information')).toBeInTheDocument();
    expect(screen.getByText('Student Wi-Fi Connect')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });
    expect(screen.getByText('Print Desk Standee')).toBeInTheDocument();

    const qrSvg = screen.getByTestId('manager_settings_branch_info-wifi-card-qr');
    expect(qrSvg.querySelector('rect.fill-white')).not.toBeNull();
  });

  it('toggles password visibility between masked and plain text', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });

    expect(screen.getByText('••••••••••••')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Show password'));
    expect(screen.getByText('StudyHub@2026')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Hide password'));
    expect(screen.getByText('••••••••••••')).toBeInTheDocument();
  });

  it('copies Wi-Fi credentials to clipboard when clicked', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle('Copy SSID'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('SmartLibrary_Student_5G');
    });

    fireEvent.click(screen.getByTitle('Copy Password'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('StudyHub@2026');
    });
  });

  it('opens and closes the student wifi standee modal via action buttons', async () => {
    renderComponent();

    expect(screen.queryByText('Front Desk Acrylic Standee Preview')).not.toBeInTheDocument();
    fireEvent.click(await screen.findByText('Print Desk Standee'));
    expect(screen.getByText('Front Desk Acrylic Standee Preview')).toBeInTheDocument();
    expect(screen.getByText('Scan with Camera to Connect')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Close modal'));
    expect(screen.queryByText('Front Desk Acrylic Standee Preview')).not.toBeInTheDocument();
  });

  it('copies branch summary with Wi-Fi SSID while omitting plaintext Wi-Fi password', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle('Copy complete branch profile to clipboard'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining('SmartLibrary_Student_5G'));
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.not.stringContaining('StudyHub@2026'));
    });
  });

  it('renders correctly in Hindi locale with localized labels', async () => {
    render(
      <ManagerSettingsBranchInfoHarness locale="hi" messages={messagesHi}>
        <ManagerSettingsBranchInfoMain />
      </ManagerSettingsBranchInfoHarness>,
    );

    expect(await screen.findByText('शाखा की जानकारी')).toBeInTheDocument();
    expect(screen.getByText('छात्र वाई-फ़ाई कनेक्ट')).toBeInTheDocument();
    expect(screen.getByText('डेस्क स्टैंडी प्रिंट करें')).toBeInTheDocument();
  });
});
