import {
  escapePayrollCsvCell,
  escapePayrollExcelCell,
  escapePayrollHtml,
  exportStaffPayrollCsv,
  exportStaffPayrollExcel,
  sharePayrollSlipWhatsApp,
} from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollExports';
import { normalizePayrollRecords } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollNormalizer';
import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { toast } from '@/lib/toast';
import { afterEach, describe, expect, it, vi } from 'vitest';

const sampleRecords: StaffSalaryRecord[] = [
  {
    id: 'pay-001',
    staffId: 'STF-01',
    staffName: 'Vikram Sharma',
    role: 'Branch Manager',
    branchId: 'BR-001',
    branchName: 'Downtown Central',
    month: '2026-11',
    baseSalary: 28000,
    allowances: 3500,
    deductions: 0,
    advanceSalaryDeduction: 0,
    netPayable: 31500,
    status: 'DISBURSED',
    disbursedAt: '2026-11-01T10:30:00Z',
    paymentMethod: 'BANK_TRANSFER',
    transactionRef: 'NEFT98234710293',
    bankDetails: {
      accountNoMasked: '•••• •••• 4819',
      ifsc: 'HDFC0001248',
      bankName: 'HDFC Bank',
    },
    attendanceStats: { totalWorkingDays: 26, presentDays: 26, absentDays: 0, leavesTaken: 0 },
  },
  {
    id: 'pay-002',
    staffId: 'STF-02',
    staffName: '=HYPERLINK("https://evil.test","Pooja")',
    role: 'Desk Assistant',
    branchId: 'BR-001',
    branchName: 'Downtown Central',
    month: '2026-11',
    baseSalary: 18000,
    allowances: 1200,
    deductions: 600,
    advanceSalaryDeduction: 1000,
    netPayable: 17600,
    status: 'PENDING',
    disbursedAt: null,
    paymentMethod: null,
    transactionRef: null,
    bankDetails: {
      accountNoMasked: '•••• •••• 8291',
      ifsc: 'SBIN0004812',
      bankName: 'State Bank of India',
    },
    attendanceStats: { totalWorkingDays: 26, presentDays: 24, absentDays: 1, leavesTaken: 1 },
  },
];

function readBlobText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') return blob.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsText(blob);
  });
}

describe('Admin Staff Payroll Export, Normalizer & WhatsApp Controls', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('escapes spreadsheet formulas and HTML while preserving finite negative numbers', () => {
    expect(escapePayrollCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapePayrollCsvCell(-250)).toBe('"-250"');
    expect(escapePayrollCsvCell('a"b')).toBe('"a""b"');
    expect(escapePayrollHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(escapePayrollExcelCell('  +cmd')).toBe('&#39;  +cmd');
  });

  it('normalizes backend minor units and hides raw UUIDs as staff codes', () => {
    const normalized = normalizePayrollRecords([
      {
        id: 'row-1',
        staffId: '550e8400-e29b-41d4-a716-446655440000',
        staffCode: 'EMP-42',
        staffName: 'Asha Devi',
        roleLabel: 'Librarian',
        branchId: 'br-1',
        branchName: 'North Wing',
        payrollMonth: '2026-11',
        currency: 'INR',
        baseSalaryMinor: 250050,
        allowancesMinor: 10000,
        deductionsMinor: 5000,
        advanceDeductionMinor: 20000,
        netPayableMinor: 235050,
        status: 'PENDING',
      },
      {
        id: 'row-2',
        staffId: '550e8400-e29b-41d4-a716-446655440001',
        staffName: 'No Code Staff',
        currency: 'INR',
        baseSalaryMinor: 100000,
      },
    ]);

    expect(normalized[0]?.staffId).toBe('EMP-42');
    expect(normalized[0]?.baseSalary).toBe(2500.5);
    expect(normalized[0]?.allowances).toBe(100);
    expect(normalized[0]?.advanceSalaryDeduction).toBe(200);
    expect(normalized[0]?.netPayable).toBe(2350.5);
    expect(normalized[1]?.staffId).toBe('—');
  });

  it('exports payroll CSV & Excel-compatible CSV with formula neutralization and handles empty arrays', async () => {
    const capturedBlobs: Blob[] = [];
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      capturedBlobs.push(blob);
      return 'blob:mock-payroll';
    });
    URL.revokeObjectURL = vi.fn();
    const infoSpy = vi.spyOn(toast, 'info').mockImplementation(() => '');
    const successSpy = vi.spyOn(toast, 'success').mockImplementation(() => '');
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      exportStaffPayrollCsv([], '2026-11');
      exportStaffPayrollExcel([], '2026-11');
      expect(infoSpy).toHaveBeenCalledTimes(2);
      expect(clickSpy).not.toHaveBeenCalled();

      exportStaffPayrollCsv(sampleRecords, '2026-11');
      exportStaffPayrollExcel(sampleRecords, '2026-11', 'hi');
      expect(clickSpy).toHaveBeenCalledTimes(2);
      expect(successSpy).toHaveBeenCalledTimes(2);
      expect(capturedBlobs).toHaveLength(2);

      const csvText = await readBlobText(capturedBlobs[0]!);
      expect(csvText).toContain('Staff ID');
      expect(csvText).toContain('"STF-01"');
      expect(csvText).toContain('"\'=HYPERLINK');
      expect(csvText).toContain('31500');

      const excelText = await readBlobText(capturedBlobs[1]!);
      expect(excelText).toContain('Staff Payroll Register');
      expect(excelText).not.toContain('Smart Library Network');
      expect(excelText).toContain('Disbursement Period');
      expect(excelText).toContain('"\'=HYPERLINK');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });

  it('shares WhatsApp salary slip without exposing bank account/UTR and handles blocked popup', () => {
    const fakePopup = { opener: {} as unknown } as Window;
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(fakePopup);
    const errorSpy = vi.spyOn(toast, 'error').mockImplementation(() => '');

    sharePayrollSlipWhatsApp(sampleRecords[0]!);
    expect(openSpy).toHaveBeenCalledTimes(1);
    const calledUrl = String(openSpy.mock.calls[0]?.[0] ?? '');
    expect(calledUrl).toContain('https://wa.me/?text=');
    const decoded = decodeURIComponent(calledUrl.split('?text=')[1] ?? '');
    expect(decoded).toContain('Vikram Sharma (STF-01)');
    expect(decoded).toContain('31,500');
    expect(decoded).not.toContain('NEFT98234710293');
    expect(decoded).not.toContain('HDFC0001248');
    expect(decoded).not.toContain('4819');
    expect(fakePopup.opener).toBeNull();

    openSpy.mockReturnValueOnce(null);
    sharePayrollSlipWhatsApp(sampleRecords[0]!);
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});
