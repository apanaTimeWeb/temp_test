import {
  fetchManagerNewAdmissionBranchInfo,
  fetchManagerNewAdmissionOptions,
  submitManagerNewAdmission,
  uploadManagerNewAdmissionDocument,
  uploadManagerNewAdmissionPhoto,
  validateManagerNewAdmissionCoupon,
} from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import { buildLiveAdmissionDerivedData } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLiveOptionsBuilder';
import { buildLiveAdmissionPayload } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPayloadBuilder';
import { parseAdmissionAmountInput } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionSubmit';
import {
  MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_new_admission/mocks/scenarios/manager_members_new_admission.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerMembersNewAdmission API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates branch-info and admission options with Zod', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO,
        message: 'OK',
        requestId: 'req-1',
      })
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO,
        message: 'OK',
        requestId: 'req-2',
      });

    const branchRes = await fetchManagerNewAdmissionBranchInfo();
    expect(branchRes.success).toBe(true);
    const optRes = await fetchManagerNewAdmissionOptions('branch-main-001');
    expect(optRes.success).toBe(true);
    if (optRes.success) {
      expect(optRes.data.plans).toHaveLength(1);
    }
  });

  it('rejects malformed branch-info payloads at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { unexpected: true },
      message: 'OK',
      requestId: 'req-3',
    });

    const res = await fetchManagerNewAdmissionBranchInfo();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on admission POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO,
      message: 'Created',
      requestId: 'req-4',
    });

    const payload = {
      fullName: 'Aarav',
      department: 'UPSC',
      securityDepositMinor: 100000,
      promiseRemarks: 'Pay by Friday',
      referredBy: 'SM-1001',
      documents: [{ id: 'doc-1', type: 'Aadhaar', fileName: 'aadhaar.pdf', status: 'Verified', uploadDate: '2026-04-01' }],
    };
    const res = await submitManagerNewAdmission(payload, 'idem-admit-1');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/new-admission',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-admit-1', body: JSON.stringify(payload) }),
    );
  });

  it('coerces string minor units in admission options schema', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        plans: [{ id: 'plan-1', name: 'Monthly', priceMinor: '120000', durationDays: '30' }],
        shifts: [],
        availableSeats: [],
        availableLockers: [],
      },
      message: 'OK',
      requestId: 'req-5',
    });

    const res = await fetchManagerNewAdmissionOptions('branch-1');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.plans[0]?.priceMinor).toBe(120000);
      expect(res.data.plans[0]?.durationDays).toBe(30);
    }
  });

  it('calls strictly own-module coupon validation endpoint and parses FLAT/PERCENT discountMinor', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        couponId: '44444444-4444-4444-8444-444444444444',
        code: 'DIS-100',
        discountType: 'FLAT',
        discountValue: 100,
        discountMinor: 10000,
        currency: 'INR',
        branchApplicability: 'MAIN BRANCH PAAN',
        validUntil: '2026-12-24',
      },
      message: 'OK',
      requestId: 'req-6',
    });

    const res = await validateManagerNewAdmissionCoupon({
      branchId: 'branch-main-001',
      code: 'DIS-100',
      amountMinor: 120000,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.code).toBe('DIS-100');
      expect(res.data.discountMinor).toBe(10000);
    }
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/new-admission/coupons/validate?branchId=branch-main-001&code=DIS-100&amountMinor=120000',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('applies Admin pricingRules (multiShiftDiscountPercent, durationTiers, reservedSeatMonthlyFee) in derived pricing', () => {
    const derived = buildLiveAdmissionDerivedData({
      liveOptions: {
        plans: [{ id: 'p-3', name: 'Quarterly', priceMinor: 0, durationDays: 90, durationLabel: '3 Months' }],
        shifts: [
          { id: 's-1', name: 'Morning', startTime: '06:00', endTime: '12:00', capacity: 30, monthlyPriceMinor: 100000 },
          { id: 's-2', name: 'Evening', startTime: '12:00', endTime: '18:00', capacity: 30, monthlyPriceMinor: 100000 },
        ],
        availableSeats: [{ id: 'st-1', seatCode: 'A-01', zoneLabel: 'Hall A' }],
        availableLockers: [],
        referrers: [],
        lockerPolicy: null,
        pricingRules: {
          multiShiftDiscountPercent: 10,
          durationTiers: [{ id: 't-3', name: '3 Months', months: 3, discountPercent: 10 }],
          reservedSeatMonthlyFee: 200,
          defaultRegistrationFee: 100,
          defaultSecurityDeposit: 500,
          lockerMonthlyFee: 150,
        },
      },
      watchedFloor: '',
      watchedShift: 'Morning + Evening (Multi-Shift)',
      selectedShifts: ['Morning', 'Evening'],
      watchedPlan: 'Quarterly',
      watchedSeat: 'A-01',
      watchedLocker: '',
      manualDiscount: 0,
      registrationFee: 0,
      securityDeposit: 0,
    });
    expect(derived.calcResult.comboDiscountMonthly).toBe(200);
    // Standard desk A-01 (Hall A) does not trigger reserved cabin surcharge.
    expect(derived.calcResult.monthlySeatSurcharge).toBe(0);
    expect(derived.calcResult.tenureDiscountAmount).toBe(540);
    expect(derived.calcResult.finalPayable).toBe(4860);

    const cabinDerived = buildLiveAdmissionDerivedData({
      liveOptions: {
        plans: [{ id: 'p-3', name: 'Quarterly', priceMinor: 0, durationDays: 90, durationLabel: '3 Months' }],
        shifts: [
          { id: 's-1', name: 'Morning', startTime: '06:00', endTime: '12:00', capacity: 30, monthlyPriceMinor: 100000 },
          { id: 's-2', name: 'Evening', startTime: '12:00', endTime: '18:00', capacity: 30, monthlyPriceMinor: 100000 },
        ],
        availableSeats: [{ id: 'st-c', seatCode: 'C-01', zoneLabel: 'Reserved Cabin Zone' }],
        availableLockers: [],
        referrers: [],
        lockerPolicy: null,
        pricingRules: {
          multiShiftDiscountPercent: 10,
          durationTiers: [{ id: 't-3', name: '3 Months', months: 3, discountPercent: 10 }],
          reservedSeatMonthlyFee: 200,
          defaultRegistrationFee: 100,
          defaultSecurityDeposit: 500,
          lockerMonthlyFee: 150,
        },
      },
      watchedFloor: '',
      watchedShift: 'Morning + Evening (Multi-Shift)',
      selectedShifts: ['Morning', 'Evening'],
      watchedPlan: 'Quarterly',
      watchedSeat: 'C-01',
      watchedLocker: '',
      manualDiscount: 0,
      registrationFee: 0,
      securityDeposit: 0,
    });
    expect(cabinDerived.calcResult.monthlySeatSurcharge).toBe(200);
    expect(cabinDerived.calcResult.tenureDiscountAmount).toBe(600);
    expect(cabinDerived.calcResult.finalPayable).toBe(5400);
  });

  it('keeps securityDeposit separate from fee finalPayable, uses shiftRatesMinor, and removes [0] seat fallback & ₹1 clamp', () => {
    const liveOptions = {
      plans: [{ id: 'p-1', name: 'Monthly', priceMinor: 100000, durationDays: 30, durationLabel: '1 Mo', shiftRatesMinor: { morning: 80000 } }],
      shifts: [
        { id: 's-1', name: 'Morning', startTime: '06:00', endTime: '12:00', capacity: 30, monthlyPriceMinor: 80000 },
        { id: 's-2', name: 'Evening', startTime: '12:00', endTime: '18:00', capacity: 30, monthlyPriceMinor: 60000 },
      ],
      availableSeats: [{ id: 'st-1', seatCode: 'A-01', zoneLabel: 'Hall A' }],
      availableLockers: [],
      referrers: [],
      lockerPolicy: { monthlyRentMinor: 0, securityDepositMinor: 0 },
      pricingRules: { multiShiftDiscountPercent: 10, durationTiers: [{ id: 't-1', name: '1 Mo', months: 1, discountPercent: 10 }], reservedSeatMonthlyFee: 0, defaultRegistrationFee: 0, defaultSecurityDeposit: 0, lockerMonthlyFee: 200 },
    };
    const derived = buildLiveAdmissionDerivedData({
      liveOptions, watchedFloor: '', watchedShift: 'Morning + Evening', selectedShifts: ['Morning', 'Evening'],
      watchedPlan: 'Monthly', watchedSeat: 'A-01', watchedLocker: '', manualDiscount: 0, registrationFee: 100, securityDeposit: 1000,
    });
    // DB shift rate 800 + extra shift 600 - 10% combo on extra shift (60) + regFee 100 = 1440; deposit 1000 kept separate! No double tenure discount on DB plan.
    expect(derived.calcResult.comboDiscountMonthly).toBe(60);
    expect(derived.calcResult.tenureDiscountAmount).toBe(0);
    expect(derived.calcResult.securityDepositAmount).toBe(1000);
    expect(derived.calcResult.finalPayable).toBe(1440);
    expect(parseAdmissionAmountInput('0', 1440)).toBe(0);

    const staleSeatPayload = buildLiveAdmissionPayload('branch-1', liveOptions, {
      fullName: 'Riya', phone: '9876543210', gender: 'Female', shift: 'Morning', seat: 'STALE-99', plan: 'Monthly', amountPaid: '0', paymentMode: 'CASH',
    }, { selectedShifts: ['Morning'], finalPayable: 0, amountPaidNum: 0, balanceDue: 0, isPartial: false, expectedDueDate: '', secDepositNum: 1000 });
    expect(staleSeatPayload).toBeNull();

    const zeroCouponPayload = buildLiveAdmissionPayload('branch-1', liveOptions, {
      fullName: 'Riya', phone: '9876543210', gender: 'Female', shift: 'Morning + Evening', seat: 'A-01', plan: 'Monthly', amountPaid: '0', paymentMode: 'CASH',
    }, { selectedShifts: ['Morning', 'Evening'], finalPayable: 0, amountPaidNum: 0, balanceDue: 0, isPartial: false, expectedDueDate: '', secDepositNum: 1000 });
    expect(zeroCouponPayload?.amountPaidMinor).toBe(0);
    expect(zeroCouponPayload?.securityDepositMinor).toBe(100000);
    expect(zeroCouponPayload?.additionalShiftIds).toEqual(['s-2']);
  });

  it('forwards Idempotency-Key on photo and document uploads (matches BE IdempotencyInterceptor)', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({ success: true, data: { memberId: 'm1', storageKey: 'p.png', mimeType: 'image/png', sizeBytes: 10 }, message: 'OK', requestId: 'r-p' })
      .mockResolvedValueOnce({ success: true, data: { memberId: 'm1', document: { id: 'd1' } }, message: 'OK', requestId: 'r-d' });

    const photo = new File([new Uint8Array([1, 2, 3])], 'a.png', { type: 'image/png' });
    const doc = new File([new Uint8Array([1, 2, 3])], 'a.pdf', { type: 'application/pdf' });
    await uploadManagerNewAdmissionPhoto('m1', photo, '11111111-1111-4111-8111-111111111111');
    await uploadManagerNewAdmissionDocument('m1', doc, { id: 'd1', type: 'Aadhaar Card' }, '22222222-2222-4222-8222-222222222222');

    expect(mockedApiFetch).toHaveBeenNthCalledWith(
      1,
      '/api/v1/manager/members/new-admission/m1/photo',
      expect.objectContaining({ method: 'POST', idempotencyKey: '11111111-1111-4111-8111-111111111111' }),
    );
    expect(mockedApiFetch).toHaveBeenNthCalledWith(
      2,
      '/api/v1/manager/members/new-admission/m1/documents',
      expect.objectContaining({ method: 'POST', idempotencyKey: '22222222-2222-4222-8222-222222222222' }),
    );
  });
});
