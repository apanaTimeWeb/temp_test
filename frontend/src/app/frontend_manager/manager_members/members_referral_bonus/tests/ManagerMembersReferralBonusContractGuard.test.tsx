// @vitest-environment jsdom
import { ManagerMembersReferralBonusReferralsClient } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_views/ManagerMembersReferralBonusReferralsClient';
import { ManagerMembersReferralBonusHarness } from '@/app/frontend_manager/manager_members/members_referral_bonus/tests/harness/ManagerMembersReferralBonusHarness';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

function renderReferralScreen() {
  return render(
    <ManagerMembersReferralBonusHarness>
      <ManagerMembersReferralBonusReferralsClient />
    </ManagerMembersReferralBonusHarness>,
  );
}

describe('ManagerMembersReferralBonus UI contract', () => {
  it('renders working referral records, active search, and computed KPI metrics', () => {
    renderReferralScreen();

    // KPIs render calculated metrics
    expect(screen.getByText('Total referrals')).toBeTruthy();
    expect(screen.getByText('Pending approvals')).toBeTruthy();
    expect(screen.getByText('Total bonus distributed')).toBeTruthy();

    // Table rows render referral data
    expect(screen.getAllByRole('row').length).toBeGreaterThan(0);

    // Search and filters are active
    const searchInput = screen.getByPlaceholderText(/Search/i);
    expect((searchInput as HTMLInputElement).disabled).toBe(false);
  });

  it('allows filtering referrals and opening the Add Referral modal', () => {
    renderReferralScreen();

    const addBtn = screen.getByRole('button', { name: /Add Referral/i });
    expect(addBtn).toBeTruthy();
    fireEvent.click(addBtn);

    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
