import { ManagerAssetsRegisterConfirmModal } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterConfirmModal';
import { ManagerAssetsRegisterHarness } from '@/app/frontend_manager/manager_accounts_assets/assets_register/tests/harness/ManagerAssetsRegisterHarness';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const sampleAsset: ManagerAssetsRegisterAsset = {
  id: 201,
  name: 'Water Purifier RO+UV',
  category: 'Appliance',
  purchaseDate: '2026-05-10',
  purchaseValue: 1800000,
  currentValue: 1800000,
  location: 'Pantry Floor 1',
  status: 'active',
};

describe('ManagerAssetsRegisterConfirmModal', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterConfirmModal
          isOpen={false}
          assetData={null}
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />
      </ManagerAssetsRegisterHarness>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders correctly with asset details when open in EN', () => {
    render(
      <ManagerAssetsRegisterHarness locale="en">
        <ManagerAssetsRegisterConfirmModal
          isOpen={true}
          assetData={sampleAsset}
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />
      </ManagerAssetsRegisterHarness>,
    );

    expect(screen.getByRole('alertdialog')).toBeDefined();
    expect(screen.getByText('Confirm Asset Registration')).toBeDefined();
    expect(screen.getByText(/Water Purifier RO\+UV/)).toBeDefined();
  });

  it('renders localized Hindi labels when locale is hi', () => {
    render(
      <ManagerAssetsRegisterHarness locale="hi">
        <ManagerAssetsRegisterConfirmModal
          isOpen={true}
          assetData={sampleAsset}
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />
      </ManagerAssetsRegisterHarness>,
    );

    expect(screen.getByText('संपत्ति पंजीकरण की पुष्टि करें')).toBeDefined();
    expect(screen.getByText('पुष्टि करें और दर्ज करें')).toBeDefined();
  });

  it('triggers onConfirm and disables buttons while pending', () => {
    const handleConfirm = vi.fn();
    const { rerender } = render(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterConfirmModal
          isOpen={true}
          assetData={sampleAsset}
          onConfirm={handleConfirm}
          onCancel={vi.fn()}
        />
      </ManagerAssetsRegisterHarness>,
    );

    fireEvent.click(screen.getByText('Confirm & Register'));
    expect(handleConfirm).toHaveBeenCalledTimes(1);

    rerender(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterConfirmModal
          isOpen={true}
          assetData={sampleAsset}
          isPending={true}
          onConfirm={handleConfirm}
          onCancel={vi.fn()}
        />
      </ManagerAssetsRegisterHarness>,
    );

    expect(screen.getByText('Registering...').closest('button')).toBeDisabled();
  });

  it('triggers onCancel when Cancel button or Escape key is pressed', () => {
    const handleCancel = vi.fn();
    render(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterConfirmModal
          isOpen={true}
          assetData={sampleAsset}
          onConfirm={vi.fn()}
          onCancel={handleCancel}
        />
      </ManagerAssetsRegisterHarness>,
    );

    fireEvent.click(screen.getByText('Cancel'));
    expect(handleCancel).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleCancel).toHaveBeenCalledTimes(2);
  });
});
