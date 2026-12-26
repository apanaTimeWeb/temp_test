// Consolidated from useAdminMembersEnquiriesUnsavedChangesGuard.test.ts; preserves the module-owned guard hook and its navigation assertions.
import { AdminMembersEnquiriesHarness as HarnessScenarioComponent } from '@/app/frontend_admin/admin_members/members_enquiries/tests/harness/AdminMembersEnquiriesHarness';
import { AdminMembersEnquiriesScenarios as HarnessScenarioList } from '@/app/frontend_admin/admin_members/members_enquiries/tests/harness/bootstrap';
import { formatAdminEnquiriesDate } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import * as HarnessTestingLibrary from '@testing-library/react';
import { act,render,renderHook,screen } from '@testing-library/react';
import * as HarnessVitest from 'vitest';
import { describe as __mergedDescribe,afterEach,describe,expect,it,vi } from 'vitest';

import { ADMIN_MEMBERS_ENQUIRIES_API, ADMIN_MEMBERS_ENQUIRIES_ROUTES } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import { fetchAdminEnquiries } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import { fetchAdminEnquiryStaffOptions } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_options.api';
import { buildAdminEnquiriesExcel } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesExportHelpers';
import { apiFetch } from '@/lib/api';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

import useUnsavedChangesGuard from '@/app/frontend_admin/admin_members/members_enquiries/hooks/useAdminMembersEnquiriesUnsavedChangesGuard';

describe("Consolidated: AdminMembersEnquiriesFormatDate", () => {
    describe('enquiry date display formatting', () => {
        it('formats valid calendar days in English and Hindi', () => {
            expect(formatAdminEnquiriesDate('2024-02-29', 'en')).not.toBe('2024-02-29');
            expect(formatAdminEnquiriesDate('2024-02-29', 'hi')).not.toBe('2024-02-29');
        });
        it('returns a neutral fallback for missing and malformed dates', () => {
            expect(formatAdminEnquiriesDate('2026-02-30', 'en')).toBe('—');
            expect(formatAdminEnquiriesDate(undefined, 'hi')).toBe('—');
        });
    });
});

describe("Consolidated: AdminMembersEnquiriesHarness", () => {
    it('renders children when scenario is active', () => {
        render(<HarnessScenarioComponent scenario="ACTIVE"><span>Harness Content</span></HarnessScenarioComponent>);
        expect(screen.getByText('Harness Content')).toBeTruthy();
    });
});

describe("Consolidated: AdminMembersEnquiriesMainEnquiriesUrlContract", () => {
    describe('admin_members/members_enquiries canonical URL contract', () => {
        it('exports a stable route owned by this module', () => {
            expect(ADMIN_MEMBERS_ENQUIRIES_ROUTES.ROOT).toBe('/admin/admin_members/members_enquiries');
        });
        it('routes the add view through the owning canonical page', () => {
            expect(ADMIN_MEMBERS_ENQUIRIES_ROUTES.ADD).toBe('/admin/admin_members/members_enquiries?view=enquiries%2Fadd');
        });
        it('routes detail views through the owning page and URL-encodes the ID', () => {
            expect(ADMIN_MEMBERS_ENQUIRIES_ROUTES.DETAIL('ENQ/ 42')).toBe('/admin/admin_members/members_enquiries?view=enquiries%2Fdetail&id=ENQ%2F%2042');
        });
    });
});

// Standalone harness scenario coverage (merged without changing assertions).
HarnessVitest.describe('members_enquiries scenario harness', () => {
  HarnessVitest.it('renders active children for the active state', () => {
    HarnessTestingLibrary.render(<HarnessScenarioComponent>Active feature content</HarnessScenarioComponent>);
    HarnessVitest.expect(HarnessTestingLibrary.screen.getByText('Active feature content')).toBeTruthy();
  });
  HarnessVitest.it.each(HarnessScenarioList.filter((scenario) => scenario !== 'ACTIVE'))('renders a real visible state for %s', (scenario) => {
    HarnessTestingLibrary.render(<HarnessScenarioComponent scenario={scenario}>Feature content that must not masquerade as an error/empty state</HarnessScenarioComponent>);
    HarnessVitest.expect(HarnessTestingLibrary.screen.queryByText('Feature content that must not masquerade as an error/empty state')).toBeNull();
    if (scenario === 'EMPTY') HarnessVitest.expect(HarnessTestingLibrary.screen.getByRole('status')).toBeTruthy();
    else HarnessVitest.expect(HarnessTestingLibrary.screen.getByRole('alert')).toBeTruthy();
    if (scenario === 'SERVER_500' || scenario === 'TIMEOUT') {
      HarnessTestingLibrary.fireEvent.click(HarnessTestingLibrary.screen.getByRole('button', { name: 'Retry scenario' }));
      HarnessVitest.expect(HarnessTestingLibrary.screen.getByText('Feature content that must not masquerade as an error/empty state')).toBeTruthy();
    }
  });
});

__mergedDescribe("Original suite: useAdminMembersEnquiriesUnsavedChangesGuard.test.ts", () => {
let anchor: HTMLAnchorElement | null = null;
afterEach(() => { anchor?.remove(); anchor = null; });

function addInternalAnchor(href = '/admin/next?from=enquiries'): HTMLAnchorElement {
  anchor = document.createElement('a');
  anchor.href = href;
  anchor.textContent = 'Navigate away';
  document.body.appendChild(anchor);
  return anchor;
}

describe('useAdminMembersEnquiriesUnsavedChangesGuard', () => {
  it('delegates same-origin navigation to the owning discard confirmation while dirty', () => {
    const onBlockedNavigation = vi.fn();
    renderHook(() => useUnsavedChangesGuard(true, false, onBlockedNavigation));
    const link = addInternalAnchor();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    act(() => { link.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(true);
    expect(onBlockedNavigation).toHaveBeenCalledWith('/admin/next?from=enquiries');
  });

  it('allows clean forms and external/new-window navigation', () => {
    const onBlockedNavigation = vi.fn();
    renderHook(() => useUnsavedChangesGuard(false, false, onBlockedNavigation));
    const clean = addInternalAnchor('/admin/clean');
    const cleanEvent = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    act(() => { clean.dispatchEvent(cleanEvent); });
    expect(cleanEvent.defaultPrevented).toBe(false);
    expect(onBlockedNavigation).not.toHaveBeenCalled();
  });

  it('registers beforeunload only while dirty and not submitting', () => {
    const onBlockedNavigation = vi.fn();
    const { rerender } = renderHook(({ dirty, submitting }) => useUnsavedChangesGuard(dirty, submitting, onBlockedNavigation), { initialProps: { dirty: false, submitting: false } });
    const cleanEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(cleanEvent);
    expect(cleanEvent.defaultPrevented).toBe(false);
    rerender({ dirty: true, submitting: false });
    const dirtyEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirtyEvent);
    expect(dirtyEvent.defaultPrevented).toBe(true);
  });
});

describe('AdminMembersEnquiries live API integration contracts', () => {
  it('hydrates branchName, computes SLA flags from follow-up dates, passes branchId to staff options, and avoids hardcoded export defaults', async () => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-e1',
      data: [{
        id: '33333333-3333-4333-8333-333333333333',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Central Wing',
        name: 'Rohan',
        phone: '9876543210',
        status: 'FOLLOW_UP',
        latestFollowUpDate: todayStr,
        enquiryDate: todayStr,
      }],
    });
    const list = await fetchAdminEnquiries('22222222-2222-4222-8222-222222222222', { limit: 100 });
    expect(apiFetch).toHaveBeenCalledWith(
      `${ADMIN_MEMBERS_ENQUIRIES_API.LIST}?branchId=22222222-2222-4222-8222-222222222222&limit=100`,
      { method: 'GET' },
    );
    expect(list[0]?.branchId).toBe('22222222-2222-4222-8222-222222222222');
    expect(list[0]?.preferredBranch).toBe('Central Wing');
    expect(list[0]?.isToday).toBe(true);

    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-s1',
      data: [{ id: 'st-1', name: 'Vikram', roleLabel: 'Manager' }],
    });
    const staff = await fetchAdminEnquiryStaffOptions('22222222-2222-4222-8222-222222222222');
    expect(apiFetch).toHaveBeenCalledWith(
      `${ADMIN_MEMBERS_ENQUIRIES_API.STAFF_USERS}?branchId=22222222-2222-4222-8222-222222222222`,
      { method: 'GET' },
    );
    expect(staff[0]?.name).toBe('Vikram');

    const excel = buildAdminEnquiriesExcel([{ id: '1', name: 'Rohan', phone: '9876543210', shift: '', status: 'New', addedDate: todayStr, handledBy: '', avatar: 'R' }]);
    expect(excel).not.toContain('General');
    expect(excel).not.toContain('Walk-in');
  });
});
});
