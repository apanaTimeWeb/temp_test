import { describe, expect, it } from 'vitest';
import {
  ADMIN_STAFF_PAYROLL_QUERY_KEYS,
  buildStaffPayrollScopeKey,
} from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.query_keys';
import { ADMIN_STAFF_PAYROLL_ROUTES } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.url_config';
import {
  ADMIN_STAFF_PAYROLL_HTTP_STATUS,
  ADMIN_STAFF_PAYROLL_SKELETON_KPIS,
  ADMIN_STAFF_PAYROLL_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_staff/staff_payroll/constants/admin_staff_payroll.constants';
import { CreatePayrollInputSchema } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import {
  escapePayrollCsvCell,
  escapePayrollExcelCell,
} from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollExports';
import { resolveAdminStaffPayrollErrorMessage } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/resolveAdminStaffPayrollErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';

describe('staff_payroll enhancements', () => {
  it('sanitizes unsafe internal/Prisma/SQL ApiResponseError messages', () => {
    const err = new ApiResponseError('PrismaClientKnownRequestError: SQL syntax stack trace', {
      statusCode: ADMIN_STAFF_PAYROLL_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    });
    expect(resolveAdminStaffPayrollErrorMessage(err, { generic: 'Safe fallback' })).toBe('Safe fallback');
  });

  it('maps timeout, 504, 500+, raw backend codes, and network errors safely', () => {
    const timeoutErr = new ApiResponseError('timeout', {
      statusCode: ADMIN_STAFF_PAYROLL_HTTP_STATUS.REQUEST_TIMEOUT,
    });
    const gwTimeoutErr = new ApiResponseError('upstream timed out', {
      statusCode: ADMIN_STAFF_PAYROLL_HTTP_STATUS.GATEWAY_TIMEOUT,
    });
    const serverErr = new ApiResponseError('Something detailed', {
      statusCode: ADMIN_STAFF_PAYROLL_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    });
    const rawCodeErr = new ApiResponseError('ADMIN_STAFF_PAYROLL_CONFLICT', {
      statusCode: 409,
    });
    const ormErr = new ApiResponseError('TypeORM queryfailed constraint violation', {
      statusCode: 400,
    });
    const networkErr = new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' });
    expect(resolveAdminStaffPayrollErrorMessage(timeoutErr, { timeout: 'Timed out' })).toBe('Timed out');
    expect(resolveAdminStaffPayrollErrorMessage(gwTimeoutErr, { timeout: 'Timed out' })).toBe('Timed out');
    expect(resolveAdminStaffPayrollErrorMessage(serverErr, { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffPayrollErrorMessage(rawCodeErr, { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffPayrollErrorMessage(ormErr, { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffPayrollErrorMessage(networkErr, { network: 'No internet' })).toBe('No internet');
  });

  it('neutralizes formula injection and escapes HTML in CSV and Excel cells', () => {
    expect(escapePayrollCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapePayrollExcelCell('=1+1<script>&"\'')).toBe("&#39;=1+1&lt;script&gt;&amp;&quot;&#39;");
    expect(escapePayrollCsvCell(28500)).toBe('"28500"');
  });

  it('includes role, libraryId, branchId, and userId in query and scope keys', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };
    expect(buildStaffPayrollScopeKey(scopeA)).not.toBe(buildStaffPayrollScopeKey(scopeB));
    expect(ADMIN_STAFF_PAYROLL_QUERY_KEYS.list(scopeA)).not.toEqual(
      ADMIN_STAFF_PAYROLL_QUERY_KEYS.list(scopeB),
    );
  });

  it('exports stable skeleton keys and module-owned canonical index route', () => {
    expect(ADMIN_STAFF_PAYROLL_SKELETON_KPIS.length).toBe(4);
    expect(ADMIN_STAFF_PAYROLL_SKELETON_ROWS.length).toBe(5);
    expect(ADMIN_STAFF_PAYROLL_ROUTES.INDEX).toBe('/admin/admin_staff/staff_payroll');
  });

  it('validates CreatePayrollInputSchema strictly with UUID, month, currency, and decimal minor rules', () => {
    const valid = CreatePayrollInputSchema.safeParse({
      branchId: '22222222-2222-4222-8222-222222222222',
      staffId: '33333333-3333-4333-8333-333333333333',
      payrollMonth: '2026-12',
      baseSalary: '25000.50',
      allowances: '500',
      deductions: '0',
      advance: '',
      currency: 'inr',
    });
    expect(valid.success).toBe(true);

    const invalid = CreatePayrollInputSchema.safeParse({
      branchId: 'bad',
      staffId: 'not-a-uuid',
      payrollMonth: '2026-13',
      baseSalary: '0',
      allowances: '-5',
      deductions: '1.234',
      advance: 'abc',
      currency: 'IN',
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      const fields = new Set(invalid.error.issues.map((i) => i.path[0]));
      expect(fields.has('branchId')).toBe(true);
      expect(fields.has('staffId')).toBe(true);
      expect(fields.has('payrollMonth')).toBe(true);
      expect(fields.has('baseSalary')).toBe(true);
      expect(fields.has('allowances')).toBe(true);
      expect(fields.has('deductions')).toBe(true);
      expect(fields.has('advance')).toBe(true);
      expect(fields.has('currency')).toBe(true);
    }
  });
});
