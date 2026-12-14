import ManagerSettingsBranchInfoPage from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_views/ManagerSettingsBranchInfoPage';
import messagesEn from '@/app/frontend_manager/manager_settings/settings_branch_info/locales/manager_settings_branch_info_domain_en.json';
import messagesHi from '@/app/frontend_manager/manager_settings/settings_branch_info/locales/manager_settings_branch_info_domain_hi.json';
import { MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS } from '@/app/frontend_manager/manager_settings/settings_branch_info/mocks/scenarios/manager_settings_branch_info.scenarios';
import { ManagerSettingsBranchInfoHarness } from './harness/ManagerSettingsBranchInfoHarness';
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
    mockApiFetch.mockResolvedValue({
      success: true,
      requestId: 'req_page_test',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS.branchInfo,
    });
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockImplementation(() => Promise.resolve()),
      },
    });
  });

  const renderComponent = () => {
    return render(
      <ManagerSettingsBranchInfoHarness>
        <ManagerSettingsBranchInfoPage />
      </ManagerSettingsBranchInfoHarness>
    );
  };

  it('renders branch information header and student wifi connect card', async () => {
    renderComponent();

    expect(screen.getByText('Branch Information')).toBeInTheDocument();
    expect(screen.getByText('Student Wi-Fi Connect')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });
    expect(screen.getByText('Print Desk Standee')).toBeInTheDocument();
  });

  it('toggles password visibility between masked and plain text', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });

    // Initially masked
    expect(screen.getByText('••••••••••••')).toBeInTheDocument();

    // Toggle reveal
    const toggleBtn = screen.getByTitle('Show password');
    fireEvent.click(toggleBtn);
    expect(screen.getByText('StudyHub@2026')).toBeInTheDocument();

    // Toggle hide
    const hideBtn = screen.getByTitle('Hide password');
    fireEvent.click(hideBtn);
    expect(screen.getByText('••••••••••••')).toBeInTheDocument();
  });

  it('copies Wi-Fi credentials to clipboard when clicked', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });

    const copySsidBtn = screen.getByTitle('Copy SSID');
    fireEvent.click(copySsidBtn);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('SmartLibrary_Student_5G');

    const copyPwdBtn = screen.getByTitle('Copy Password');
    fireEvent.click(copyPwdBtn);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('StudyHub@2026');
  });

  it('opens and closes the student wifi standee modal via action buttons', () => {
    renderComponent();

    // Initially modal is closed
    expect(screen.queryByText('Front Desk Acrylic Standee Preview')).not.toBeInTheDocument();

    // Click Print Desk Standee button
    const openModalBtn = screen.getByText('Print Desk Standee');
    fireEvent.click(openModalBtn);

    // Modal is now open
    expect(screen.getByText('Front Desk Acrylic Standee Preview')).toBeInTheDocument();
    expect(screen.getByText('Scan with Phone Camera to Auto-Connect')).toBeInTheDocument();

    // Close the modal
    const closeBtn = screen.getByTitle('Close modal');
    fireEvent.click(closeBtn);

    // Modal is closed
    expect(screen.queryByText('Front Desk Acrylic Standee Preview')).not.toBeInTheDocument();
  });

  it('includes student wifi credentials in the complete branch summary copy', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SmartLibrary_Student_5G')).toBeInTheDocument();
    });

    const shareBtn = screen.getByTitle('Copy complete branch profile to clipboard');
    fireEvent.click(shareBtn);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('SmartLibrary_Student_5G')
    );
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('StudyHub@2026')
    );
  });

  it('renders correctly in Hindi locale with localized labels', () => {
    render(
      <ManagerSettingsBranchInfoHarness locale="hi" messages={messagesHi}>
        <ManagerSettingsBranchInfoPage />
      </ManagerSettingsBranchInfoHarness>
    );

    expect(screen.getByText('शाखा की जानकारी')).toBeInTheDocument();
    expect(screen.getByText('छात्र वाई-फ़ाई कनेक्ट')).toBeInTheDocument();
    expect(screen.getByText('डेस्क स्टैंडी प्रिंट करें')).toBeInTheDocument();
  });
});
