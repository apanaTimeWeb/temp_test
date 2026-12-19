import { ManagerAssetsMaintenanceConfirmModal } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceConfirmModal';
import { ManagerAssetsMaintenanceHarness } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/tests/harness/ManagerAssetsMaintenanceHarness';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const sampleLog: MaintenanceLogItem = {
  id: 101, assetName: 'AC Unit 1.5 Ton Inverter', issue: 'Cooling coil gas leak',
  reportedDate: '2026-05-10', scheduledDate: '2026-05-12', vendor: 'Daikin Care', cost: 2500, status: 'pending',
};

describe('ManagerAssetsMaintenanceConfirmModal', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ManagerAssetsMaintenanceHarness>
        <ManagerAssetsMaintenanceConfirmModal isOpen={false} logItem={sampleLog} nextStatus="in-progress" onConfirm={vi.fn()} onCancel={vi.fn()} />
      </ManagerAssetsMaintenanceHarness>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders correctly with asset details when open', () => {
    render(
      <ManagerAssetsMaintenanceHarness>
        <ManagerAssetsMaintenanceConfirmModal isOpen logItem={sampleLog} nextStatus="in-progress" onConfirm={vi.fn()} onCancel={vi.fn()} />
      </ManagerAssetsMaintenanceHarness>,
    );
    expect(screen.getByRole('alertdialog')).toBeDefined();
    expect(screen.getByText('Start Maintenance Work')).toBeDefined();
    expect(screen.getByText('AC Unit 1.5 Ton Inverter')).toBeDefined();
  });

  it('triggers onConfirm when Confirm & Advance button is clicked', () => {
    const handleConfirm = vi.fn();
    render(
      <ManagerAssetsMaintenanceHarness>
        <ManagerAssetsMaintenanceConfirmModal isOpen logItem={sampleLog} nextStatus="in-progress" onConfirm={handleConfirm} onCancel={vi.fn()} />
      </ManagerAssetsMaintenanceHarness>,
    );
    fireEvent.click(screen.getByText('Confirm & Advance'));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it('triggers onCancel when Cancel button or Escape key is pressed', () => {
    const handleCancel = vi.fn();
    render(
      <ManagerAssetsMaintenanceHarness>
        <ManagerAssetsMaintenanceConfirmModal isOpen logItem={sampleLog} nextStatus="in-progress" onConfirm={vi.fn()} onCancel={handleCancel} />
      </ManagerAssetsMaintenanceHarness>,
    );
    fireEvent.click(screen.getByText('Cancel'));
    expect(handleCancel).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleCancel).toHaveBeenCalledTimes(2);
  });
});
