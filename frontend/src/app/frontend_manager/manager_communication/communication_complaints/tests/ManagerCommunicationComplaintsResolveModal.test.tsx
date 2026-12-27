import '@testing-library/jest-dom/vitest';
import { ManagerCommunicationComplaintsResolveModal } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsResolveModal';
import { ManagerCommunicationComplaintsHarness } from '@/app/frontend_manager/manager_communication/communication_complaints/tests/harness/ManagerCommunicationComplaintsHarness';
import type { ManagerCommunicationComplaintsComplaint } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toast } from '@/lib/toast';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ManagerCommunicationComplaintsResolveModal', () => {
  const mockComplaint: ManagerCommunicationComplaintsComplaint = {
    id: 'CMP-9901',
    title: 'AC Leaking Water',
    student: 'Amit Verma',
    phone: '9876543210',
    seatTag: 'Seat S-14 (Hall A)',
    description: 'AC unit above seat S-14 is dripping cold water.',
    status: 'Open',
    date: '2026-10-18',
    resolvedBy: null,
    resolvedDate: null,
    resolvedNote: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when not open', () => {
    const { container } = render(
      <ManagerCommunicationComplaintsHarness>
        <ManagerCommunicationComplaintsResolveModal
          complaint={mockComplaint}
          isOpen={false}
          onClose={vi.fn()}
          onConfirmResolve={vi.fn()}
        />
      </ManagerCommunicationComplaintsHarness>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('displays seat tag, masked phone, student name, and whatsapp preview in English', () => {
    render(
      <ManagerCommunicationComplaintsHarness locale="en">
        <ManagerCommunicationComplaintsResolveModal
          complaint={mockComplaint}
          isOpen={true}
          onClose={vi.fn()}
          onConfirmResolve={vi.fn()}
        />
      </ManagerCommunicationComplaintsHarness>,
    );

    expect(screen.getByText('Resolve Complaint & Notify Student')).toBeInTheDocument();
    expect(screen.getByText('Seat S-14 (Hall A)')).toBeInTheDocument();
    expect(screen.getByText('Amit Verma')).toBeInTheDocument();
    expect(screen.getByText('••••••3210')).toBeInTheDocument();
    expect(screen.queryByText('9876543210')).not.toBeInTheDocument();
    expect(screen.getByText('Student WhatsApp Preview')).toBeInTheDocument();
  });

  it('renders Hindi translations when locale is hi', () => {
    render(
      <ManagerCommunicationComplaintsHarness locale="hi">
        <ManagerCommunicationComplaintsResolveModal
          complaint={mockComplaint}
          isOpen={true}
          onClose={vi.fn()}
          onConfirmResolve={vi.fn()}
        />
      </ManagerCommunicationComplaintsHarness>,
    );

    expect(screen.getByText('शिकायत हल करें और छात्र को सूचित करें')).toBeInTheDocument();
    expect(screen.getByText('स्थिति हल करें')).toBeInTheDocument();
  });

  it('confirms resolution and closes only after server confirmation', async () => {
    const confirmSpy = vi.fn().mockResolvedValueOnce(true);
    const closeSpy = vi.fn();
    render(
      <ManagerCommunicationComplaintsHarness>
        <ManagerCommunicationComplaintsResolveModal
          complaint={mockComplaint}
          isOpen={true}
          onClose={closeSpy}
          onConfirmResolve={confirmSpy}
        />
      </ManagerCommunicationComplaintsHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Resolve Status' }));

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith(
        'CMP-9901',
        expect.stringContaining('Seat S-14 (Hall A)'),
        true,
        false,
      );
      expect(closeSpy).toHaveBeenCalledTimes(1);
      expect(toast.success).toHaveBeenCalledTimes(1);
    });
  });

  it('does NOT open WhatsApp, close, or toast success when server returns false', async () => {
    const confirmSpy = vi.fn().mockResolvedValueOnce(false);
    const closeSpy = vi.fn();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(
      <ManagerCommunicationComplaintsHarness>
        <ManagerCommunicationComplaintsResolveModal
          complaint={mockComplaint}
          isOpen={true}
          onClose={closeSpy}
          onConfirmResolve={confirmSpy}
        />
      </ManagerCommunicationComplaintsHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Resolve & Open WhatsApp' }));

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledTimes(1);
    });
    expect(openSpy).not.toHaveBeenCalled();
    expect(closeSpy).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });
});
