import { MANAGER_ACCOUNTING_SAMPLE_ASSETS as FIXTURE_SOURCE } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/mocks/manager_accounts_seat_gap_report_fixtures/ManagerAccountsSeatGapReportAssetSampleFixtures';
import type { MatchingLead } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';

export const MANAGER_ACCOUNTING_SAMPLE_ASSETS = FIXTURE_SOURCE.map((record) =>
  typeof record === 'object' && record !== null ? { ...record } : record,
);

export const DEMO_INQUIRY_LEADS: MatchingLead[] = [
  { id: 'lead-1', name: 'Amit Verma', phone: '+91 98765 11223', inquiryDate: '2 days ago', preferredShift: 'Morning', preferredFloor: '1st', budget: '₹1,000/mo', intent: 'Hot' },
  { id: 'lead-2', name: 'Sneha Gupta', phone: '+91 98112 44556', inquiryDate: 'Yesterday', preferredShift: 'Morning', preferredFloor: '1st', budget: '₹1,200/mo', intent: 'Hot' },
  { id: 'lead-3', name: 'Kunal Roy', phone: '+91 99887 66554', inquiryDate: '3 days ago', preferredShift: 'Afternoon', preferredFloor: '2nd', budget: '₹900/mo', intent: 'Warm' },
  { id: 'lead-4', name: 'Divya Sharma', phone: '+91 97654 32188', inquiryDate: 'Today', preferredShift: 'Night', preferredFloor: '1st', budget: '₹1,500/mo', intent: 'Hot' },
  { id: 'lead-5', name: 'Pooja Mehra', phone: '+91 98223 99881', inquiryDate: '4 days ago', preferredShift: 'Morning', preferredFloor: '2nd', budget: '₹1,000/mo', intent: 'Trial' },
];
