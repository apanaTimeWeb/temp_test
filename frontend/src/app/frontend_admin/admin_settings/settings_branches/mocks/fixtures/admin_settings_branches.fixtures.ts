import type { AdminSettingsBranchRecord } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';

export const ADMIN_SETTINGS_BRANCHES_FIXTURES: readonly AdminSettingsBranchRecord[] = [
  { id: 'BR-001', name: 'Downtown Central', code: 'DTC-01', manager: 'Aarav Sharma', phone: '+91 9876543210', email: 'downtown@library.in', address: '123 Main St, City', timing: '06:00 AM - 10:00 PM', totalCapacity: 120, status: 'Active' },
  { id: 'BR-002', name: 'Westside Branch', code: 'WSB-02', manager: 'Priya Patel', phone: '+91 9876543211', email: 'westside@library.in', address: '45 West Ave, City', timing: '07:00 AM - 09:00 PM', totalCapacity: 80, status: 'Active' },
  { id: 'BR-003', name: 'North Hub', code: 'NHB-03', manager: 'Rohan Verma', phone: '+91 9876543212', email: 'north@library.in', address: '78 North Rd, City', timing: '06:00 AM - 11:00 PM', totalCapacity: 60, status: 'Inactive' },
];
