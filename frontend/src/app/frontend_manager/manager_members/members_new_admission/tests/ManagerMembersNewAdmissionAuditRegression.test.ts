import { computeLiveAdmissionPricing } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLivePricing';
import { calculateAdmissionFee } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingEngine';
import { getLibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingStorage';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';
import { ManagerMembersNewAdmissionAdmissionSchema } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';

describe('Manager Members New Admission Audit Regression Tests', () => {
  it('BUG-04 & BUG-06: validates that gender is mandatory and rejects empty value', () => {
    const invalidData = {
      fullName: 'Rahul Sharma',
      phone: '9876543210',
      gender: '', // Empty should fail
      shift: 'Morning',
      seat: 'S-01',
      plan: '1 Month',
      amountPaid: '1000',
      paymentMode: 'Cash',
    };
    const result = ManagerMembersNewAdmissionAdmissionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      const genderErr = result.error.errors.find((e) => e.path.includes('gender'));
      expect(genderErr).toBeDefined();
      expect(genderErr?.message).toMatch(/select a gender/i);
    }
  });

  it('accepts valid member admission form values with documents and photoUrl', () => {
    const validData = {
      fullName: 'Priya Verma',
      phone: '9876543210',
      gender: 'Female',
      shift: 'Evening',
      seat: 'S-05',
      plan: '1 Month (Monthly)',
      amountPaid: '800',
      paymentMode: 'UPI',
      photoUrl: 'blob:http://localhost/photo.jpg',
      documents: [
        {
          id: 'doc-1',
          type: 'Aadhaar Card',
          number: '1234 5678 9012',
          fileName: 'aadhaar.pdf',
          status: 'Verified' as const,
          uploadDate: '2026-11-08',
        },
      ],
    };
    const result = ManagerMembersNewAdmissionAdmissionSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('BUG-11: library pricing engine includes Afternoon shift', () => {
    const config = getLibraryPricingConfig();
    const afternoonShift = config.shifts.find((s) => s.id === 'Afternoon');
    expect(afternoonShift).toBeDefined();
    expect(afternoonShift?.name).toBe('Afternoon Shift');
    expect(afternoonShift?.startTime).toBe('11:00 AM');
    expect(afternoonShift?.endTime).toBe('04:00 PM');
  });

  it('calculates admission fee accurately for single and multi-shift configurations', () => {
    const singleShiftFee = calculateAdmissionFee({
      selectedShifts: ['Afternoon'],
      planDurationKey: '1_month',
    });
    expect(singleShiftFee.finalPayable).toBe(600);

    const multiShiftFee = calculateAdmissionFee({
      selectedShifts: ['Morning', 'Evening'],
      planDurationKey: '1_month',
    });
    // Base 700 + 700 = 1400, with 10% multi-shift discount = 1260
    expect(multiShiftFee.finalPayable).toBe(1260);
  });

  it('calculates multi-head composite billing including registration fee and security deposit', () => {
    const compositeFee = calculateAdmissionFee({
      selectedShifts: ['Morning'],
      planDurationKey: '1_month',
      hasLocker: true,
      registrationFee: 200,
      securityDeposit: 500,
    });
    // Shift: 700 + Locker: 200 = 900 grossTenureFee
    // Gross: 900 + Reg Fee: 200 + Sec Deposit: 500 = 1600 finalPayable
    expect(compositeFee.grossTenureFee).toBe(900); // 700 shift + 200 locker
    expect(compositeFee.registrationFeeAmount).toBe(200);
    expect(compositeFee.securityDepositAmount).toBe(500);
    expect(compositeFee.finalPayable).toBe(1600);

    const regBreakdown = compositeFee.breakdown.find((b) => b.label.includes('Registration Fee'));
    const secBreakdown = compositeFee.breakdown.find((b) => b.label.includes('Security Deposit'));
    expect(regBreakdown).toBeDefined();
    expect(regBreakdown?.amount).toBe(200);
    expect(secBreakdown).toBeDefined();
    expect(secBreakdown?.amount).toBe(500);
  });

  it('accepts admission form values with registration fee and security deposit', () => {
    const validCompositeData = {
      fullName: 'Vikram Malhotra',
      phone: '9876543210',
      gender: 'Male',
      shift: 'Morning',
      seat: 'S-02',
      plan: '1 Month',
      registrationFee: '200',
      securityDeposit: '500',
      amountPaid: '1700',
      paymentMode: 'Cash',
    };
    const result = ManagerMembersNewAdmissionAdmissionSchema.safeParse(validCompositeData);
    expect(result.success).toBe(true);
  });

  it('BUG-01: ensures no PII is exposed in DOM data attributes in ManagerMembersNewAdmissionMain.tsx', () => {
    const mainPath = join(__dirname, '../components/ManagerMembersNewAdmissionMain.tsx');
    const content = readFileSync(mainPath, 'utf8');
    expect(content).not.toContain('data-route-phone');
    expect(content).not.toContain('data-route-name');
    expect(content).not.toContain('data-route-smart-id');
  });

  it('BUG-13: ensures locker localization string is properly capitalized in English locale', () => {
    const localePath = join(__dirname, '../locales/manager_members_new_admission_domain_en.json');
    const content = JSON.parse(readFileSync(localePath, 'utf8'));
    expect(content.manager.manager_new_admission.ui.locker).toBe('Locker');
  });

  it('BUG-23: ensures shift selection buttons include WCAG visible focus indicators', () => {
    const enrollmentPath = join(
      __dirname,
      '../components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionEnrollmentSection.tsx'
    );
    const content = readFileSync(enrollmentPath, 'utf8');
    expect(content).toContain('focus-visible:ring-2');
    expect(content).toContain('focus-visible:ring-focus-ring');
  });

  it('BUG-05: ensures confirmation modal handles focus restoration on dismissal', () => {
    const confirmHookPath = join(__dirname, '../hooks/useManagerMembersNewAdmissionConfirm.tsx');
    const content = readFileSync(confirmHookPath, 'utf8');
    expect(content).toContain('previousFocusRef');
    expect(content).toContain('previousFocusRef.current.focus()');
  });

  it('S5-B1: matches BE computeAuthoritativeGrossMinor for shift-derived plans with duration tier discount & locker', () => {
    const { calcResult } = computeLiveAdmissionPricing({
      liveOptions: {
        plans: [{ id: 'p-1', name: 'Quarterly', durationDays: 90, priceMinor: 0, durationLabel: '3 Months' }],
        shifts: [{ id: 's-1', name: 'Morning', startTime: '06:00', endTime: '12:00', capacity: 20, monthlyPriceMinor: 75000 }],
        availableSeats: [{ id: 'seat-1', seatCode: 'A1', zoneLabel: 'Hall A' }],
        availableLockers: [{ id: 'lock-1', lockerCode: 'L1' }],
        referrers: [],
        lockerPolicy: { monthlyRentMinor: 20000, securityDepositMinor: 50000 },
        pricingRules: {
          multiShiftDiscountPercent: 0,
          reservedSeatMonthlyFee: 0,
          lockerMonthlyFee: 200,
          defaultRegistrationFee: 0,
          defaultSecurityDeposit: 500,
          durationTiers: [{ id: 't-3', name: 'Quarterly', months: 3, discountPercent: 15 }],
        },
      },
      liveShifts: [{ id: 'Morning', name: 'Morning', startTime: '06:00', endTime: '12:00', hours: '06:00 - 12:00', monthlyPrice: 750, badge: '20 seats' }],
      selectedShifts: ['Morning'],
      watchedPlan: 'Quarterly',
      watchedSeat: 'A1',
      watchedLocker: 'L1',
      lockerMonthlyFee: 200,
      manualDiscount: 0,
      registrationFee: 0,
      securityDeposit: 500,
    });
    // Shift 750*3 = 2250 + 600 locker = 2850 -> 15% tier = 428 -> 2422; manualDiscountAmount = 0 (no double discount).
    expect(calcResult.tenureDiscountAmount).toBe(428);
    expect(calcResult.manualDiscountAmount).toBe(0);
    expect(calcResult.finalPayable).toBe(2422);
  });
});
