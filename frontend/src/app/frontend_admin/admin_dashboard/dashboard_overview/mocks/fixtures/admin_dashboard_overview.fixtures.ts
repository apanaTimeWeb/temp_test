// RESPONSIBILITY: Synthetic multi-tier MSW fixtures matching backend AdminDashboardOverviewDomain & branchSummary shapes.
import type {
  AdminDashboardBranchSummaryPayload,
  AdminDashboardBranchSummaryRow,
  AdminDashboardOverviewPayload,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';

const SAMPLE_CITIES = ['New Delhi', 'Noida', 'Gurugram', 'Jaipur', 'Lucknow'] as const;
const SAMPLE_MANAGERS = [
  'Vikram Singh',
  'Priya Nair',
  'Rohan Verma',
  'Ananya Sharma',
  'Amit Patel',
] as const;

export function generateMockBranchSummaryRows(count: number): AdminDashboardBranchSummaryRow[] {
  return Array.from({ length: count }, (_, idx) => {
    const seq = idx + 1;
    const totalSeats = 60 + (idx % 5) * 20;
    const occupiedSeats = idx === 3 ? 0 : Math.min(totalSeats, 30 + ((idx * 11) % (totalSeats - 10)));
    const revenueMinor = String((150000 + idx * 17500) * 100);
    const expensesMinor = String((60000 + idx * 6500) * 100);
    return {
      branchId: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
      branchName: `Central Study Branch ${seq}`,
      city: idx % 7 === 0 ? null : SAMPLE_CITIES[idx % SAMPLE_CITIES.length],
      managerName: idx % 6 === 0 ? null : SAMPLE_MANAGERS[idx % SAMPLE_MANAGERS.length],
      activeMembers: 40 + (idx % 40),
      occupiedSeats,
      totalSeats,
      revenueMinor,
      expensesMinor,
      renewalRate: 55 + ((idx * 9) % 45),
      openComplaints: idx % 3 === 0 ? (idx % 4) + 1 : 0,
    };
  });
}

export const MOCK_ADMIN_DASHBOARD_OVERVIEW_DATA: AdminDashboardOverviewPayload = {
  activeMembers: 342,
  operatingBranches: 125,
  totalMembers: 410,
  expiringMembers: 19,
  occupiedSeats: 280,
  totalSeats: 360,
  totalLockers: 120,
  occupiedLockers: 94,
  monthlyRevenueMinor: '48500000',
  monthlyExpenseMinor: '19200000',
  pendingDuesMinor: '3400000',
  openComplaints: 5,
  openEnquiries: 14,
  unreadNotifications: 7,
  currency: 'INR',
};

export const MOCK_BRANCH_SUMMARY_TIER_1_SMALL: AdminDashboardBranchSummaryPayload = {
  currency: 'INR',
  branchSummary: generateMockBranchSummaryRows(10),
};

export const MOCK_BRANCH_SUMMARY_TIER_2_MEDIUM: AdminDashboardBranchSummaryPayload = {
  currency: 'INR',
  branchSummary: generateMockBranchSummaryRows(100),
};

export const MOCK_BRANCH_SUMMARY_TIER_3_STRESS: AdminDashboardBranchSummaryPayload = {
  currency: 'INR',
  branchSummary: generateMockBranchSummaryRows(500),
};
