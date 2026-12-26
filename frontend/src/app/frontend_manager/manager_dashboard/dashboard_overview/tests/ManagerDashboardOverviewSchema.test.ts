import { ManagerDashboardOverviewDataSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/schemas/ManagerDashboardOverviewSchema';
import { describe,expect,it } from 'vitest';

describe('ManagerDashboardOverviewDataSchema', () => {
  it('accepts an explicit empty dashboard response with all required collections present', () => {
    expect(ManagerDashboardOverviewDataSchema.safeParse({ kpiData: [], seatData: [], actionItems: [], recentAdmissions: [], recentEnquiries: [] }).success).toBe(true);
  });

  it('rejects missing required collection fields', () => {
    expect(ManagerDashboardOverviewDataSchema.safeParse({ kpiData: [] }).success).toBe(false);
  });

  it('rejects unknown business states instead of treating them as available', () => {
    const result = ManagerDashboardOverviewDataSchema.safeParse({
      kpiData: [], seatData: [{ id: 'A-1', status: 'mystery' }], actionItems: [], recentAdmissions: [], recentEnquiries: [],
    });
    expect(result.success).toBe(false);
  });

  it('derives presentation classes and destinations from validated business values', () => {
    const result = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [{ title: 'Students', value: 10, trend: '+1%', icon: 'Users', iconClass: 'bg-indigo-500' }],
      seatData: [], actionItems: [{ title: 'Fees due today', count: '3', countClass: 'raw-class', href: 'javascript:alert(1)' }],
      recentAdmissions: [], recentEnquiries: [],
    });
    expect(result.kpiData[0].iconClass).toBe('mgr-kpi-icon--primary');
    expect(result.actionItems[0].countClass).toBe('mgr-badge mgr-badge--danger');
    expect(result.actionItems[0].href).toBe('/frontend_manager/manager_finance/finance_collect_fee');
  });

  it('validates deep-link destinations for action items and renewal routes', () => {
    const result = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [],
      seatData: [],
      actionItems: [
        { title: 'Renewals due', count: '6' },
        { title: 'New enquiries', count: '5' },
      ],
      recentAdmissions: [],
      recentEnquiries: [],
    });
    expect(result.actionItems[0].href).toBe('/frontend_manager/manager_finance/finance_renewals');
    expect(result.actionItems[0].showRenew).toBe(true);
    expect(result.actionItems[1].href).toBe('/frontend_manager/manager_members/members_enquiries');
  });

  it('validates liveShift, cashDrawer, operationalAlerts, and birthdays widgets from backend', () => {
    const result = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [],
      seatData: [],
      actionItems: [],
      recentAdmissions: [],
      recentEnquiries: [{ id: 'enq-1', name: 'Riya', phone: '9876543210', status: 'New' }],
      liveShift: {
        currentShiftName: 'Morning Shift',
        shiftTiming: '06:00 - 14:00',
        timeRemaining: 'Ends 14:00',
        activeOccupancy: 12,
        totalCapacity: 40,
        overstayCount: 1,
      },
      cashDrawer: {
        cashInDrawerMinor: 150000,
        digitalCollectionsMinor: 250000,
        totalCollectionsMinor: 400000,
        currency: 'INR',
        settlementStatus: 'pending',
      },
      operationalAlerts: {
        dropoutRiskCount: 2,
        facilityTicketsCount: 1,
        hotLeadsCount: 4,
      },
      birthdays: [
        {
          id: 'mem-1',
          name: 'Aarav',
          smartId: 'LIB-101',
          seat: 'A-12',
          shift: 'Morning',
          branch: 'Main',
          phone: '9876543210',
          age: 22,
        },
      ],
    });
    expect(result.liveShift?.currentShiftName).toBe('Morning Shift');
    expect(result.cashDrawer?.totalCollectionsMinor).toBe(400000);
    expect(result.operationalAlerts?.facilityTicketsCount).toBe(1);
    expect(result.birthdays).toHaveLength(1);
  });

  it('supports maintenance/broken seats, signed negative net cash drawer, multi-currency totals, and empty birthday phone', () => {
    const result = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [],
      seatData: [
        { id: 'M-1', status: 'maintenance' },
        { id: 'B-1', status: 'broken' },
      ],
      actionItems: [],
      recentAdmissions: [],
      recentEnquiries: [],
      cashDrawer: {
        cashInDrawerMinor: -20000,
        digitalCollectionsMinor: 10000,
        totalCollectionsMinor: -10000,
        currency: 'USD',
        currencyTotals: [
          { currency: 'USD', cashInDrawerMinor: -20000, digitalCollectionsMinor: 10000, totalCollectionsMinor: -10000 },
        ],
        settlementStatus: 'pending',
      },
      birthdays: [
        { id: 'mem-2', name: 'Kavya', smartId: 'LIB-102', seat: 'A-1', shift: 'Morning', branch: '', phone: '' },
      ],
    });
    expect(result.seatData[0].status).toBe('maintenance');
    expect(result.seatData[1].status).toBe('broken');
    expect(result.cashDrawer?.cashInDrawerMinor).toBe(-20000);
    expect(result.birthdays?.[0].phone).toBe('');
  });
});
