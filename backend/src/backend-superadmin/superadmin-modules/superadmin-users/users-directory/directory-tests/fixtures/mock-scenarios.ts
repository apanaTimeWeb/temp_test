// RESPONSIBILITY: Superadmin module artifact for mock-scenarios.ts.
import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export const USERS_DIRECTORY_MOCK_SCENARIOS: readonly SuperadminDirectoryUserRecord[] = [
  {
    id: 'usr-001',
    name: 'Aarav Mehta',
    username: 'aarav.mehta',
    email: 'aarav@libraryos.in',
    phone: '+919811111101',
    role: 'SuperAdmin',
    branch: 'HQ Platform',
    twoFactor: true,
    status: 'Active',
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
  {
    id: 'usr-002',
    name: 'Priya Sharma',
    username: 'priya.sharma',
    email: 'priya@takshila.org',
    phone: '+919811111102',
    role: 'Admin',
    branch: 'Takshila Main',
    twoFactor: true,
    status: 'Active',
    updatedAt: '2026-06-02T00:00:00.000Z',
  },
  {
    id: 'usr-003',
    name: 'Rohan Verma',
    username: 'rohan.verma',
    email: 'rohan@nalanda.org',
    role: 'Manager',
    branch: 'Nalanda North',
    twoFactor: false,
    status: 'Locked',
    updatedAt: '2026-06-03T00:00:00.000Z',
  },
];
