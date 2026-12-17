import { fetchManagerNewAdmissionBranchInfo, fetchManagerNewAdmissionOptions } from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach,describe,expect,it,vi } from 'vitest';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));
const apiFetchMock = vi.mocked(apiFetch as (...args: Parameters<typeof apiFetch>) => Promise<ApiResponse<unknown>>);

import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';

const moduleRoot = [
  join(process.cwd(), 'src/app/frontend_manager/manager_members/members_new_admission'),
  join(process.cwd(), 'app/frontend_manager/manager_members/members_new_admission'),
  join(process.cwd(), 'frontend_manager/manager_members/members_new_admission'),
].find(existsSync);
if (!moduleRoot) throw new Error('Could not locate manager_members/members_new_admission from the test working directory.');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('student admission contract guard', () => {
  it('does not seed invented plan prices or selected inventory defaults', () => {
    const hook = readSource('hooks/useManagerMembersNewAdmissionAdmission.ts');
    expect(hook).toContain("plan: ''");
    expect(hook).toContain("seat: ''");
    expect(hook).toContain("shift: ''");
    expect(hook).toContain("amountPaid: ''");
    expect(hook).not.toContain('amountMinor');
  });

  it('guards admission form structure, pricing summary, and unsaved changes', () => {
    const payment = readSource('components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionPaymentSection.tsx');
    const enrollment = readSource('components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionEnrollmentSection.tsx');
    const summary = readSource('components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionSummary.tsx');
    expect(payment).toContain('admission-plan');
    expect(payment).toContain('admission-payment-mode');
    expect(payment).toContain('aria-invalid={Boolean(errors.plan)}');
    expect(payment).toContain('aria-invalid={Boolean(errors.paymentMode)}');
    expect(enrollment).toContain('admission-shift');
    expect(enrollment).toContain('admission-seat');
    expect(enrollment).toContain('aria-invalid={Boolean(errors.seat)}');
    expect(summary).toContain('pricingAvailable');
    expect(summary).toContain('disabled={isSubmitting}');
    expect(summary).not.toContain('disabled={!canSubmit');
    expect(summary).not.toContain('window.confirm(');
    expect(readSource('components/manager_members_new_admission_forms/ManagerMembersNewAdmissionAdmissionForm.tsx')).toContain('useManagerMembersNewAdmissionUnsavedChangesGuard');
    expect(readSource('hooks/useManagerMembersNewAdmissionUnsavedChangesGuard.ts')).toContain('beforeunload');
    expect(readSource('hooks/useManagerMembersNewAdmissionUnsavedChangesGuard.ts')).toContain('pendingAnchor.click()');
  });
});

describe('API response envelope contract', () => {
  beforeEach(() => vi.resetAllMocks());

  it('validates branch-context data from a successful API envelope', async () => {
    apiFetchMock.mockResolvedValueOnce({ success: true, message: 'ok', data: { branchId: 'branch-1' }, requestId: 'test-branch' });
    const res = await fetchManagerNewAdmissionBranchInfo();
    expect(res.success).toBe(true);
    if (res.success) expect(res.data.branchId).toBe('branch-1');
  });

  it('validates admission options from a successful API envelope', async () => {
    apiFetchMock.mockResolvedValueOnce({ success: true, message: 'ok', data: { plans: [], shifts: [], availableSeats: [], availableLockers: [] }, requestId: 'test-opts' });
    const res = await fetchManagerNewAdmissionOptions('branch-1');
    expect(res.success).toBe(true);
  });

  it('propagates a failed API envelope instead of parsing its null data', async () => {
    apiFetchMock.mockResolvedValueOnce({ success: false, message: 'upstream unavailable', data: null, errorCode: 'UPSTREAM_UNAVAILABLE', statusCode: 503, requestId: 'test-failure' });
    const res = await fetchManagerNewAdmissionBranchInfo();
    expect(res.success).toBe(false);
    if (!res.success) expect(res.message).toBe('upstream unavailable');
  });
});
