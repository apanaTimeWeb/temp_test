import { ManagerSettingsBranchInfoWifiModal } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_modals/ManagerSettingsBranchInfoWifiModal';
import { ManagerSettingsBranchInfoHarness } from '@/app/frontend_manager/manager_settings/settings_branch_info/tests/harness/ManagerSettingsBranchInfoHarness';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ManagerSettingsBranchInfoWifiModal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    branchName: 'Library OS - Connaught Place',
    branchCode: 'SL360-CP-01',
    managerName: 'Rahul Verma',
    managerPhone: '+91 9876543210',
    initialSsid: 'SmartLibrary_Student_5G',
    initialPassword: 'StudyHub@2026',
    initialSecurity: 'WPA' as const,
    initialFrequency: 'Dual-Band 5 GHz / 2.4 GHz High-Speed',
    onUpdateWifi: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  const renderModal = (props = defaultProps) =>
    render(
      <ManagerSettingsBranchInfoHarness>
        <ManagerSettingsBranchInfoWifiModal {...props} />
      </ManagerSettingsBranchInfoHarness>,
    );

  it('renders nothing when isOpen is false', () => {
    const { container } = renderModal({ ...defaultProps, isOpen: false });
    expect(container.firstChild).toBeNull();
  });

  it('renders standee preview, QR SVG, and branch details when open', () => {
    renderModal();
    expect(screen.getByText('Student Wi-Fi Connect QR Code')).toBeInTheDocument();
    expect(screen.getByText('Library OS - Connaught Place')).toBeInTheDocument();
    expect(screen.getAllByText('SmartLibrary_Student_5G').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('SL360-CP-01')).toBeInTheDocument();
    expect(screen.getByText('Scan with Camera to Connect')).toBeInTheDocument();
  });

  it('supports copying credentials and toggling password visibility', async () => {
    renderModal();
    fireEvent.click(screen.getByTitle('Copy SSID'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('SmartLibrary_Student_5G');
    });
    fireEvent.click(screen.getByTitle('Show password'));
    expect(screen.getByTitle('Hide password')).toBeInTheDocument();
  });

  it('shows honest error toast when clipboard writeText rejects', async () => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockRejectedValue(new Error('Permission denied')),
      },
    });
    renderModal();
    fireEvent.click(screen.getByTitle('Copy SSID'));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    });
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('keeps edit mode open and fires no duplicate success toast when onUpdateWifi returns false', async () => {
    const failingSave = vi.fn().mockResolvedValue(false);
    renderModal({ ...defaultProps, onUpdateWifi: failingSave });

    fireEvent.click(screen.getByTestId('manager_settings_branch_info-modal-btn-edit-wifi'));
    fireEvent.click(screen.getByTestId('manager_settings_branch_info-modal-btn-save-wifi'));

    await waitFor(() => {
      expect(failingSave).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId('manager_settings_branch_info-input-wifi-ssid')).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('triggers window.print when Print Standee is clicked', () => {
    vi.useFakeTimers();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderModal();

    fireEvent.click(screen.getByText('Print Standee'));
    vi.advanceTimersByTime(200);

    expect(printSpy).toHaveBeenCalled();
    printSpy.mockRestore();
    vi.useRealTimers();
  });
});
