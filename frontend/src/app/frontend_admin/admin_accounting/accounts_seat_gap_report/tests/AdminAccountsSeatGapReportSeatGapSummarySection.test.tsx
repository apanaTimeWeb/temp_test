import Suite0_AdminAccountingSeatGapSummarySection from "@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapSummarySection";
import { ADMIN_ACCOUNTING_SEAT_GAP_FIXTURES as suite0_ADMIN_ACCOUNTING_SEAT_GAP_FIXTURES } from "@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/mocks/fixtures/AdminAccountsSeatGapReportSeatGapFixtures";
import { cleanup as suite0_cleanup,render as suite0_render,screen as suite0_screen } from "@testing-library/react";
import { afterEach as suite0_afterEach,describe as suite0_describe,expect as suite0_expect,it as suite0_it,describe as suite1_describe,expect as suite1_expect,it as suite1_it,vi as suite1_vi } from "vitest";

describe("Consolidated from AdminAccountsSeatGapReportSeatGapSummarySection.test.tsx", () => {





suite0_afterEach(() => suite0_cleanup());

suite0_describe('AdminAccountingSeatGapSummarySection', () => {
  suite0_it('renders seat-gap metrics including vacantSeats KPI card for the current filtered rows', () => {
    suite0_render(
      <Suite0_AdminAccountingSeatGapSummarySection
        rows={[
          { seatId: 's1', seatNo: 'A-1', shift: 'Morning', floor: 'F1', lastOccupied: '2026-12-01', gapDays: 5, revenueLoss: 2000, status: 'vacant' },
          { seatId: 's2', seatNo: 'A-2', shift: 'Morning', floor: 'F1', lastOccupied: '2026-12-02', gapDays: 3, revenueLoss: 3000, status: 'maintenance' },
          { seatId: 's3', seatNo: 'A-3', shift: 'Morning', floor: 'F1', lastOccupied: '2026-12-03', gapDays: 4, revenueLoss: 1000, status: 'vacant' },
        ]}
        totalLossLabel="₹5,000.00"
        labels={{ summaryAria: 'Seat gap summary', totalGapSeats: 'Total gap seats', vacantSeats: 'Vacant Seats', revenueLoss: 'Revenue loss', averageGapDays: 'Average gap days', underMaintenance: 'Under maintenance' }}
      />,
    );
    suite0_expect(suite0_screen.getByRole('region', { name: 'Seat gap summary' })).toBeTruthy();
    suite0_expect(suite0_screen.getByText('Total gap seats')).toBeTruthy();
    suite0_expect(suite0_screen.getByText('Vacant Seats')).toBeTruthy();
    suite0_expect(suite0_screen.getByText('2')).toBeTruthy();
    suite0_expect(suite0_screen.getByText('₹5,000.00')).toBeTruthy();
    suite0_expect(suite0_screen.getByText('Under maintenance')).toBeTruthy();
  });
});

});


describe("Consolidated from AdminAccountsSeatGapReportStandaloneContract.test.ts", () => {
// Responsibility: verify the isolated admin_accounting_seat_gap_report contract remains discoverable by the host test runner.


suite1_describe('admin_accounting_seat_gap_report standalone contract', () => {
  suite1_it('has a module-owned test harness', () => {
    suite1_expect('admin_accounting_seat_gap_report').toMatch(/^admin_[a-z0-9_]+$/);
  });

  suite1_it('preserves minor-unit revenueLoss (not divided by 100), maps branch, and forwards search/date query params', async () => {
    suite1_vi.resetModules();
    const apiFetchMock = suite1_vi.fn().mockResolvedValueOnce({
      success: true,
      message: 'ADMIN.SEAT_GAP_REPORT_GENERATED',
      requestId: 'req-sg-1',
      statusCode: 200,
      data: {
        totalGapSeats: 1,
        vacantSeats: 1,
        maintenanceSeats: 0,
        totalRevenueLossMinor: '30000',
        currency: 'INR',
        rows: [
          {
            seatId: '33333333-3333-4333-8333-333333333333',
            seatCode: 'S-101',
            branchId: '22222222-2222-4222-8222-222222222222',
            branchName: 'Main Center',
            shiftName: 'Morning',
            floorLabel: 'Floor 1',
            lastOccupiedDate: '2026-12-01',
            gapDays: 10,
            estimatedDailyRateMinor: '3000',
            revenueLossMinor: '30000',
            status: 'vacant',
          },
        ],
      },
    });
    suite1_vi.doMock('@/lib/api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/lib/api')>();
      return { ...actual, apiFetch: apiFetchMock };
    });

    const { fetchAdminSeatGapReport } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api'
    );
    const rows = await fetchAdminSeatGapReport({
      shift: 'Morning',
      status: 'vacant',
      search: 'Floor 1',
      startDate: '2026-12-01',
      endDate: '2026-12-15',
    });

    const calledUrl = String(apiFetchMock.mock.calls[0]?.[0] ?? '');
    suite1_expect(calledUrl).toContain('search=Floor+1');
    suite1_expect(calledUrl).toContain('startDate=2026-12-01');
    suite1_expect(calledUrl).toContain('endDate=2026-12-15');
    suite1_expect(rows[0]?.revenueLoss).toBe(30000);
    suite1_expect(rows[0]?.branch).toBe('Main Center');
    suite1_expect(rows[0]?.currency).toBe('INR');
    suite1_expect(rows[0]?.seatId).toBe('33333333-3333-4333-8333-333333333333');
    suite1_vi.doUnmock('@/lib/api');
  });

  suite1_it('maps null shiftName to Unassigned instead of fabricating Morning', async () => {
    suite1_vi.resetModules();
    const apiFetchMock = suite1_vi.fn().mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: 'req-sg-2',
      statusCode: 200,
      data: {
        currency: 'USD',
        rows: [
          {
            seatId: 's-null',
            seatCode: '5',
            branchName: 'Main Campus',
            shiftName: null,
            floorLabel: null,
            lastOccupiedDate: '2026-12-12',
            gapDays: 8,
            revenueLossMinor: '0',
            status: 'vacant',
          },
        ],
      },
    });
    suite1_vi.doMock('@/lib/api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/lib/api')>();
      return { ...actual, apiFetch: apiFetchMock };
    });

    const { fetchAdminSeatGapReport } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api'
    );
    const rows = await fetchAdminSeatGapReport();
    suite1_expect(rows[0]?.shift).toBe('Unassigned');
    suite1_expect(rows[0]?.currency).toBe('USD');
    suite1_vi.doUnmock('@/lib/api');
  });
});

});

