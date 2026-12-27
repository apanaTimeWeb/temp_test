import '@testing-library/jest-dom/vitest';
import { ManagerCommunicationNotificationCenterFlyerModal } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerModal';
import { ManagerCommunicationNotificationCenterHarness } from '@/app/frontend_manager/manager_communication/communication_notification_center/tests/harness/ManagerCommunicationNotificationCenterHarness';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ManagerCommunicationNotificationCenterFlyerModal', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockImplementation(() => Promise.resolve()),
      },
    });
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <ManagerCommunicationNotificationCenterHarness>
        <ManagerCommunicationNotificationCenterFlyerModal isOpen={false} onClose={vi.fn()} />
      </ManagerCommunicationNotificationCenterHarness>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders A4 flyer preview without fabricated helpline numbers', () => {
    render(
      <ManagerCommunicationNotificationCenterHarness locale="en">
        <ManagerCommunicationNotificationCenterFlyerModal isOpen={true} onClose={vi.fn()} />
      </ManagerCommunicationNotificationCenterHarness>,
    );

    expect(screen.getByText('A4 Noticeboard Flyer Generator')).toBeInTheDocument();
    expect(screen.getAllByText(/अवकाश सूचना/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/9876543210/)).not.toBeInTheDocument();
    expect(screen.getByText('Print A4 Flyer')).toBeInTheDocument();
  });

  it('renders Hindi translations when locale is hi', () => {
    render(
      <ManagerCommunicationNotificationCenterHarness locale="hi">
        <ManagerCommunicationNotificationCenterFlyerModal isOpen={true} onClose={vi.fn()} />
      </ManagerCommunicationNotificationCenterHarness>,
    );

    expect(screen.getByText('A4 नोटिसबोर्ड फ़्लायर जनरेटर')).toBeInTheDocument();
    expect(screen.getByText('A4 फ़्लायर प्रिंट करें')).toBeInTheDocument();
  });

  it('switches templates and copies formatted notice text to clipboard', async () => {
    render(
      <ManagerCommunicationNotificationCenterHarness>
        <ManagerCommunicationNotificationCenterFlyerModal isOpen={true} onClose={vi.fn()} />
      </ManagerCommunicationNotificationCenterHarness>,
    );

    fireEvent.click(screen.getByText(/विद्युत व AC रखरखाव/i));
    expect(screen.getAllByText(/विद्युत व AC रखरखाव/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Copy Notice Text' }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining('विद्युत व AC रखरखाव'),
      );
    });
  });

  it('triggers window.print after Print A4 Flyer click', async () => {
    vi.useFakeTimers();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(
      <ManagerCommunicationNotificationCenterHarness>
        <ManagerCommunicationNotificationCenterFlyerModal isOpen={true} onClose={vi.fn()} />
      </ManagerCommunicationNotificationCenterHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Print A4 Flyer' }));
    vi.advanceTimersByTime(200);
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
    vi.useRealTimers();
  });

  it('keeps printable A4 preview visible for print (not wrapped in print:hidden) and syncs updated draft props', () => {
    const { rerender } = render(
      <ManagerCommunicationNotificationCenterHarness>
        <ManagerCommunicationNotificationCenterFlyerModal
          isOpen={true}
          onClose={vi.fn()}
          customDraftTitle="Initial Draft Title"
          customDraftBody="Initial Draft Body"
        />
      </ManagerCommunicationNotificationCenterHarness>,
    );
    const printableZone = document.getElementById('printable-a4-notice-zone');
    expect(printableZone).toBeTruthy();
    expect(printableZone?.closest('.print\\:hidden')).toBeNull();
    expect(screen.getByText('Initial Draft Title')).toBeInTheDocument();

    rerender(
      <ManagerCommunicationNotificationCenterHarness>
        <ManagerCommunicationNotificationCenterFlyerModal
          isOpen={true}
          onClose={vi.fn()}
          customDraftTitle="Updated Draft Title"
          customDraftBody="Updated Draft Body"
        />
      </ManagerCommunicationNotificationCenterHarness>,
    );
    expect(screen.getByText('Updated Draft Title')).toBeInTheDocument();
    expect(screen.getByText('Updated Draft Body')).toBeInTheDocument();
  });
});
