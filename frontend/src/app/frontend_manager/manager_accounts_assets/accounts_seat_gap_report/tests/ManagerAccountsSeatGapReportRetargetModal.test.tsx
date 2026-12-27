import { fireEvent,render,screen } from '@testing-library/react';
import { beforeEach,describe,expect,it,vi } from 'vitest';
import { ManagerAccountsSeatGapReportRetargetModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetModal';
import { DEMO_INQUIRY_LEADS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/mocks/manager_accounts_seat_gap_report_fixtures/ManagerAccountsSeatGapReportDemoRepository';
import { ManagerAccountsSeatGapReportHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/tests/harness/ManagerAccountsSeatGapReportHarness';
import type { GapRow } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';

function renderWithHarness(ui: React.ReactElement) {
  return render(<ManagerAccountsSeatGapReportHarness>{ui}</ManagerAccountsSeatGapReportHarness>);
}

vi.mock('@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.api', () => ({
  fetchManagerSeatGapReport: vi.fn(async () => ({ success: true, message: 'OK', requestId: 'req-gap-0', data: [] })),
  fetchManagerSeatGapEnquiries: vi.fn(async () => ({ success: true, message: 'OK', requestId: 'req-gap-1', data: DEMO_INQUIRY_LEADS })),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ManagerAccountsSeatGapReportRetargetModal', () => {
  const mockSeat: GapRow = {
    seatNo: 'S-07',
    shift: 'Morning Shift (6 AM - 2 PM)',
    floor: '1st Floor',
    lastOccupied: '2026-04-01',
    gapDays: 14,
    revenueLoss: 140000,
    status: 'vacant',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof window !== 'undefined') {
      window.open = vi.fn();
    }
    if (typeof navigator !== 'undefined') {
      Object.assign(navigator, {
        clipboard: {
          writeText: vi.fn().mockResolvedValue(undefined),
        },
      });
    }
  });

  it('renders modal with vacant seat context and matching inquiry leads', async () => {
    renderWithHarness(
      <ManagerAccountsSeatGapReportRetargetModal
        isOpen={true}
        seat={mockSeat}
        onClose={vi.fn()}
      />
    );

    // Title and stats
    expect(
      screen.getByText(/Seat Retargeting: Match Inquiries & Send Offer/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/14 days/i).length).toBeGreaterThanOrEqual(1);

    // Matching leads should be rendered
    expect(await screen.findByText('Amit Verma')).toBeInTheDocument();
    expect(screen.getByText('Sneha Gupta')).toBeInTheDocument();
  });

  it('updates generated WhatsApp message when offer incentive changes', async () => {
    renderWithHarness(
      <ManagerAccountsSeatGapReportRetargetModal
        isOpen={true}
        seat={mockSeat}
        onClose={vi.fn()}
      />
    );

    await screen.findByText('Amit Verma');
    // Initial offer: ₹100 instant registration waiver
    expect(
      screen.getByText(/Special ₹100 instant registration waiver/i)
    ).toBeInTheDocument();

    // Click on "2-Day Trial" offer
    const trialBtn = screen.getByRole('button', { name: /2-Day Trial/i });
    fireEvent.click(trialBtn);

    expect(
      screen.getByText(/Complimentary 2-Day free study trial pass included!/i)
    ).toBeInTheDocument();
  });

  it('triggers WhatsApp send action on button click', async () => {
    const onOfferSent = vi.fn();
    renderWithHarness(
      <ManagerAccountsSeatGapReportRetargetModal
        isOpen={true}
        seat={mockSeat}
        onClose={vi.fn()}
        onOfferSent={onOfferSent}
      />
    );

    await screen.findByText('Amit Verma');
    const sendBtn = screen.getByRole('button', { name: /Send WhatsApp Offer to/i });
    fireEvent.click(sendBtn);

    expect(window.open).toHaveBeenCalled();
    expect(onOfferSent).toHaveBeenCalled();
  });

  it('supports honestly copying offer draft for all matching leads', async () => {
    const onOfferSent = vi.fn();
    const onClose = vi.fn();
    renderWithHarness(
      <ManagerAccountsSeatGapReportRetargetModal
        isOpen={true}
        seat={mockSeat}
        onClose={onClose}
        onOfferSent={onOfferSent}
      />
    );

    await screen.findByText('Amit Verma');
    const copyDraftBtn = screen.getByRole('button', { name: /Copy Sample Draft \(Not Logged\)/i });
    fireEvent.click(copyDraftBtn);

    await vi.waitFor(() => {
      expect(onOfferSent).toHaveBeenCalledWith(expect.anything(), 'broadcast_draft_copied');
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('shows error toast and keeps modal open when clipboard copy rejects', async () => {
    const { toast } = await import('sonner');
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    const onCloseFail = vi.fn();
    renderWithHarness(
      <ManagerAccountsSeatGapReportRetargetModal
        isOpen={true}
        seat={mockSeat}
        onClose={onCloseFail}
      />
    );
    await screen.findByText('Amit Verma');
    fireEvent.click(screen.getByRole('button', { name: /Copy Sample Draft \(Not Logged\)/i }));
    await vi.waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    });
    expect(onCloseFail).not.toHaveBeenCalled();
  });
});
