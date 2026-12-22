import { type PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import enMessages from '@/app/frontend_superadmin/superadmin_branches/branches_overview/locales/superadmin_branches_overview_en.json';
import { useSuperadminBranchesOverview } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/hooks/useSuperadminBranchesOverview';

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: PropsWithChildren) => (
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
  return Wrapper;
}

const TEST_BRANCHES = [
  {
    id: 'br-1',
    code: 'APX-01',
    name: 'Apex Main Branch',
    libraryId: 'lib-1',
    libraryName: 'Apex Study Library Group',
    city: 'Delhi',
    state: 'Delhi',
    address: 'Connaught Place',
    pinCode: '110001',
    phone: '+91 9876543210',
    email: 'main@apex.com',
    managerName: 'Aarav Sharma',
    managerEmail: 'aarav@apex.com',
    managerPhone: '+91 9876543210',
    openingDate: '2025-01-01',
    workingHours: '08:00 AM - 10:00 PM',
    weeklyHolidays: 'Sunday',
    capacity: 120,
    activeMembers: 90,
    adminName: 'Rajesh Sharma',
    adminEmail: 'rajesh@apex.com',
    plan: 'Standard Plan',
    status: 'active',
    outstandingBooks: 0,
    memberDues: 0,
    cashBalance: 0,
    physicalBooks: 500,
    isArchived: false,
    allowedModules: { lockers: true },
    createdAt: '2025-01-01',
  },
  {
    id: 'br-2',
    code: 'APX-02',
    name: 'Apex North Branch',
    libraryId: 'lib-1',
    libraryName: 'Apex Study Library Group',
    city: 'Delhi',
    state: 'Delhi',
    address: 'Rohini Sec 7',
    pinCode: '110085',
    phone: '+91 9876543211',
    email: 'north@apex.com',
    managerName: 'Neha Verma',
    managerEmail: 'neha@apex.com',
    managerPhone: '+91 9876543211',
    openingDate: '2025-02-01',
    workingHours: '08:00 AM - 10:00 PM',
    weeklyHolidays: 'Sunday',
    capacity: 100,
    activeMembers: 80,
    adminName: 'Rajesh Sharma',
    adminEmail: 'rajesh@apex.com',
    plan: 'Standard Plan',
    status: 'active',
    outstandingBooks: 2,
    memberDues: 1500,
    cashBalance: 0,
    physicalBooks: 400,
    isArchived: false,
    allowedModules: { lockers: true },
    createdAt: '2025-02-01',
  },
];

const TEST_LIBRARIES = [
  { id: 'lib-1', name: 'Apex Study Library Group', plan: 'Standard Plan', maxBranchesAllowed: 5, branches: 2 },
  { id: 'lib-3', name: 'Nalanda Digital Study Center', plan: 'Enterprise (Tier 1)', maxBranchesAllowed: 3, branches: 3 },
];

vi.mock('@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api', () => ({
  fetchSuperadminBranchesApi: vi.fn(async () => ({ success: true, data: TEST_BRANCHES })),
  fetchSuperadminBranchesLibrariesApi: vi.fn(async () => ({ success: true, data: TEST_LIBRARIES })),
  fetchSuperadminBranchAuditLogsApi: vi.fn(async () => ({ success: true, data: [] })),
  createSuperadminBranchApi: vi.fn(async () => ({ success: true, data: { id: 'branch-created-1' } })),
  updateSuperadminBranchApi: vi.fn(async () => ({ success: true, data: {} })),
  updateSuperadminBranchStatusApi: vi.fn(async () => ({ success: true, data: {} })),
  transferSuperadminBranchManagerApi: vi.fn(async () => ({ success: true, data: {} })),
}));

describe('useSuperadminBranchesOverview Hook', () => {
  it('initializes with branches and audit logs', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.branches.length).toBeGreaterThan(0));
    await waitFor(() => expect(result.current.availableLibraries.length).toBeGreaterThan(0));
    expect(Array.isArray(result.current.auditLogs)).toBe(true);
  });

  it('enforces unique branch code check when creating a branch', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.branches.length).toBeGreaterThan(0));
    const existingCode = result.current.branches[0].code;

    await act(async () => {
      const res = await result.current.createBranch({
        code: existingCode,
        name: 'Duplicate Branch',
        libraryId: 'lib-1',
        libraryName: 'Apex Study Library Group',
        city: 'Delhi',
        state: 'Delhi',
        address: 'Test Address',
        pinCode: '110001',
        phone: '+91 9999999999',
        email: 'dup@branch.com',
        managerName: 'Test Manager',
        managerEmail: 'tm@test.com',
        managerPhone: '+91 9999999999',
        openingDate: '2026-03-01',
        workingHours: '08:00 AM - 10:00 PM',
        weeklyHolidays: 'Sunday',
        capacity: 100,
        activeMembers: 0,
        adminName: 'Rajesh Sharma',
        adminEmail: 'rajesh@apex.com',
        plan: 'Standard Plan',
        outstandingBooks: 0,
        memberDues: 0,
        cashBalance: 0,
        physicalBooks: 0,
        isArchived: false,
        allowedModules: { lockers: true },
      });
      expect(res.success).toBe(false);
      expect(res.error).toContain('already exists');
    });
  });

  it('allows creating a branch with a unique code and scopes it to library', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.branches.length).toBeGreaterThan(0));
    await waitFor(() => expect(result.current.availableLibraries.length).toBeGreaterThan(0));
    const uniqueCode = 'BR-TEST-UNIQUE-99';

    await act(async () => {
      const res = await result.current.createBranch({
        code: uniqueCode,
        name: 'Unique Test Branch',
        libraryId: 'lib-1',
        libraryName: 'Apex Study Library Group',
        city: 'Jaipur',
        state: 'Rajasthan',
        address: 'Plot 4, MI Road',
        pinCode: '302001',
        phone: '+91 9888877777',
        email: 'jaipur@apexlib.in',
        managerName: 'Vikas Meena',
        managerEmail: 'vikas@apexlib.in',
        managerPhone: '+91 9888877777',
        openingDate: '2026-04-01',
        workingHours: '08:00 AM - 10:00 PM',
        weeklyHolidays: 'Sunday',
        capacity: 120,
        activeMembers: 0,
        adminName: 'Rajesh Sharma',
        adminEmail: 'rajesh.sharma@apexlib.in',
        plan: 'Standard Plan',
        outstandingBooks: 0,
        memberDues: 0,
        cashBalance: 0,
        physicalBooks: 0,
        isArchived: false,
        allowedModules: { lockers: true, seatBooking: true },
      });
      expect(res.success).toBe(true);
    });

    const created = result.current.branches.find((b) => b.code === uniqueCode);
    expect(created).toBeDefined();
    expect(created?.name).toBe('Unique Test Branch');
    expect(created?.libraryId).toBe('lib-1');
  });

  it('blocks branch creation when library has reached maximum allowed branches in plan (e.g. Nalanda 3 of 3)', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.availableLibraries.length).toBeGreaterThan(0));
    // lib-3 has maxBranchesAllowed: 3 and currentBranchCount: 3
    await act(async () => {
      const res = await result.current.createBranch({
        code: 'BR-NAL-4TH-BRANCH',
        name: 'Nalanda 4th Branch Attempt',
        libraryId: 'lib-3',
        libraryName: 'Nalanda Digital Study Center',
        city: 'Kota',
        state: 'Rajasthan',
        address: 'Talwandi Circle, Kota',
        pinCode: '324005',
        phone: '+91 9988776655',
        email: 'branch4@nalandastudy.invalid',
        managerName: 'New Manager',
        managerEmail: 'nm@nalandastudy.invalid',
        managerPhone: '+91 9988776655',
        openingDate: '2026-05-01',
        workingHours: '06:00 AM - 11:00 PM',
        weeklyHolidays: 'None',
        capacity: 150,
        activeMembers: 0,
        adminName: 'Rajesh Meena',
        adminEmail: 'rajesh@nalandastudy.invalid',
        plan: 'Enterprise (Tier 1)',
        outstandingBooks: 0,
        memberDues: 0,
        cashBalance: 0,
        physicalBooks: 0,
        isArchived: false,
        allowedModules: { lockers: true, members: true },
      });
      expect(res.success).toBe(false);
      expect(res.error).toContain('Branch limit reached');
      expect(res.error).toContain('3 of 3 allowed branches');
    });
  });

  it('blocks branch closure if member dues exist', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.branches.length).toBeGreaterThan(0));
    // Branch with pending member dues
    const branchWithLiabilities = result.current.branches.find((b) => b.memberDues > 0);
    expect(branchWithLiabilities).toBeDefined();

    await act(async () => {
      const res = await result.current.closeBranch(branchWithLiabilities!.id, 'Closure request');
      expect(res.success).toBe(false);
      expect(res.error).toBeDefined();
    });
  });

  it('allows closing a branch when dues are clear', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.branches.length).toBeGreaterThan(0));
    // Find branch with 0 liabilities
    const cleanBranch = result.current.branches.find((b) => b.memberDues === 0 && b.status === 'active');
    expect(cleanBranch).toBeDefined();

    await act(async () => {
      const res = await result.current.closeBranch(cleanBranch!.id, 'Clean closure per policy');
      expect(res.success).toBe(true);
    });

    const updated = result.current.branches.find((b) => b.id === cleanBranch!.id);
    expect(updated?.status).toBe('closed');
    expect(updated?.isArchived).toBe(true);
  });

  it('suspends one branch without affecting sibling branches', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.branches.length).toBeGreaterThan(0));
    const lib1Branches = result.current.branches.filter((b) => b.libraryId === 'lib-1');
    expect(lib1Branches.length).toBeGreaterThanOrEqual(2);

    const targetBranch = lib1Branches[0];
    const siblingBranch = lib1Branches[1];

    await act(async () => {
      await result.current.suspendBranch(targetBranch.id, 'Routine audit check');
    });

    const targetUpdated = result.current.branches.find((b) => b.id === targetBranch.id);
    const siblingUpdated = result.current.branches.find((b) => b.id === siblingBranch.id);

    expect(targetUpdated?.status).toBe('suspended');
    expect(siblingUpdated?.status).toBe('active'); // Sibling is NOT suspended
  });

  it('transfers manager and records audit log', async () => {
    const { result } = renderHook(() => useSuperadminBranchesOverview(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.branches.length).toBeGreaterThan(0));
    const targetBranch = result.current.branches[0];

    await act(async () => {
      await result.current.transferManager(
        targetBranch.id,
        { name: 'Dr. Anita Roy', email: 'anita.roy@library.in', phone: '+91 9123456789' },
        'SuperAdmin quarterly re-assignment',
      );
    });

    const updated = result.current.branches.find((b) => b.id === targetBranch.id);
    expect(updated?.managerName).toBe('Dr. Anita Roy');
    expect(updated?.managerEmail).toBe('anita.roy@library.in');

    const auditLog = result.current.auditLogs.find((l) => l.branchId === targetBranch.id && l.action === 'TRANSFER_MANAGER');
    expect(auditLog).toBeDefined();
    expect(auditLog?.reason).toBe('SuperAdmin quarterly re-assignment');
  });
});
