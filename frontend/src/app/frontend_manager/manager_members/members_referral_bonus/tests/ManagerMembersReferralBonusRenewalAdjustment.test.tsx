// @vitest-environment jsdom
import * as apiModule from '@/lib/api';
import { MANAGER_MEMBERS_REFERRAL_BONUS_API } from '@/app/frontend_manager/manager_members/members_referral_bonus/config/manager_members_referral_bonus.url_config';
import { ManagerMembersReferralBonusReferralsClient } from '@/app/frontend_manager/manager_members/members_referral_bonus/components/manager_members_referral_bonus_views/ManagerMembersReferralBonusReferralsClient';
import {
  getInitialReferrals,
  MANAGER_REFERRAL_MEMBER_CANDIDATES,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/mocks/manager_members_referral_bonus_fixtures/ManagerMembersReferralBonusFixtures';
import {
  applyReferralBonusToNextRenewal,
  getReferralRenewalFinanceUrl,
  parseBonusNumber,
  parseReferrerInfo,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusRenewalAdjustment';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ManagerMembersReferralBonusHarness } from '@/app/frontend_manager/manager_members/members_referral_bonus/tests/harness/ManagerMembersReferralBonusHarness';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('ManagerMembersReferralBonusRenewalAdjustment', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('Utility Functions', () => {
    it('parseBonusNumber parses exact numeric values and returns 0 on invalid strings', () => {
      expect(parseBonusNumber('₹500')).toBe(500);
      expect(parseBonusNumber('₹300.50')).toBe(300.5);
      expect(parseBonusNumber('200')).toBe(200);
      expect(parseBonusNumber(450)).toBe(450);
      expect(parseBonusNumber('invalid')).toBe(0);
    });

    it('parseReferrerInfo parses name, ID and matches member candidate', () => {
      const enriched = MANAGER_REFERRAL_MEMBER_CANDIDATES.map((c) =>
        c.id === 'LIB-1042' ? { ...c, monthlyFee: 1800 } : c,
      );
      const details = parseReferrerInfo('Amit Sharma (LIB-1042)', enriched);
      expect(details.name).toBe('Amit Sharma');
      expect(details.smartId).toBe('LIB-1042');
      expect(details.phone).toBe('9876543210');
      expect(details.monthlyFee).toBe(1800);
    });

    it('getReferralRenewalFinanceUrl uses non-PII memberId UUID (never member name)', () => {
      const url = getReferralRenewalFinanceUrl('22222222-2222-4222-8222-222222222222', 500, 'REF-101');
      expect(url).toContain('/frontend_manager/manager_finance/finance_renewals?');
      expect(url).toContain('memberId=22222222-2222-4222-8222-222222222222');
      expect(url).not.toContain('name=');
      expect(url).toContain('discount=500');
      expect(url).toContain('refId=REF-101');
    });

    it('applyReferralBonusToNextRenewal computes live fee without localStorage persistence', () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
      const enriched = MANAGER_REFERRAL_MEMBER_CANDIDATES.map((c) =>
        c.id === 'LIB-1042' ? { ...c, monthlyFee: 1800 } : c,
      );
      const result = applyReferralBonusToNextRenewal(
        'REF-101',
        'Amit Sharma (LIB-1042)',
        'Rohan Verma',
        500,
        enriched,
      );
      expect(result.success).toBe(true);
      expect(result.netFee).toBe(1300);
      expect(localStorage.getItem('manager_referral_renewals_ledger')).toBeNull();
      expect(dispatchSpy).not.toHaveBeenCalled();
    });
  });

  describe('UI Integration', () => {
    it('opens Apply to Renewal modal with live candidates, never max="0", and awaits API', async () => {
      let approveCalled = false;
      vi.spyOn(apiModule, 'apiFetch').mockImplementation((async (endpoint: string, init?: RequestInit) => {
        if (endpoint === MANAGER_MEMBERS_REFERRAL_BONUS_API.MEMBERS_DIRECTORY) {
          return {
            success: true,
            message: 'OK',
            data: MANAGER_REFERRAL_MEMBER_CANDIDATES,
            requestId: 'test-referral-members',
            statusCode: 200,
          };
        }
        if (endpoint.endsWith('/approve') && init?.method === 'PATCH') {
          approveCalled = true;
          return {
            success: true,
            message: 'Approved',
            data: { id: 'REF-101', status: 'Adjusted in Renewal', balanceMinor: 0 },
            requestId: 'test-referral-approve',
            statusCode: 200,
          };
        }
        return {
          success: true,
          message: 'OK',
          data: getInitialReferrals(),
          requestId: 'test-referrals-list',
          statusCode: 200,
        };
      }) as unknown as typeof apiModule.apiFetch);

      render(
        <ManagerMembersReferralBonusHarness>
          <ManagerMembersReferralBonusReferralsClient />
        </ManagerMembersReferralBonusHarness>,
      );

      const applyButtons = await screen.findAllByRole('button', { name: /Apply to Renewal/i });
      fireEvent.click(applyButtons[0]);

      expect(screen.getByRole('dialog', { name: /Apply Referral Bonus to Renewal/i })).toBeTruthy();
      const discountInput = screen.getByLabelText(/Renewal Discount Amount/i) as HTMLInputElement;
      expect(discountInput.getAttribute('max')).not.toBe('0');

      fireEvent.click(screen.getByRole('button', { name: '₹300' }));
      fireEvent.click(screen.getByRole('button', { name: /Apply to Next Renewal/i }));

      await waitFor(() => {
        expect(approveCalled).toBe(true);
      });
      expect(localStorage.getItem('manager_referral_renewals_ledger')).toBeNull();
    });
  });
});
