import {
  formatAlumniExportId,
  maskAlumniPhoneForDisplay,
  sanitizeManagerAlumniCsvCell,
} from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniCsv';
import { describe,expect,it } from 'vitest';

describe('ManagerMembersAlumniCsv', () => {
  it('neutralizes spreadsheet formula prefixes, including leading whitespace/control characters', () => {
    for (const value of ['=1+1', '+cmd', '-1+2', '@SUM(A1:A2)', '  =1+1', '\t=1+1', '\uFEFF=1+1']) {
      expect(sanitizeManagerAlumniCsvCell(value)).toMatch(/^"'/);
    }
  });
  it('preserves ordinary values and correctly escapes CSV quotes', () => {
    expect(sanitizeManagerAlumniCsvCell('Ada Lovelace')).toBe('"Ada Lovelace"');
    expect(sanitizeManagerAlumniCsvCell('O"Brien, Jr')).toBe('"O""Brien, Jr"');
    expect(sanitizeManagerAlumniCsvCell('')).toBe('""');
  });
  it('masks phones and replaces raw 36-char UUIDs with Smart ID or 8-char prefix', () => {
    expect(maskAlumniPhoneForDisplay('9876543210')).toBe('98****3210');
    expect(maskAlumniPhoneForDisplay('+91-9876543210')).toBe('91****3210');
    expect(maskAlumniPhoneForDisplay('1234')).toBe('••••');
    expect(maskAlumniPhoneForDisplay('')).toBe('—');
    expect(formatAlumniExportId({ id: '12345678-1234-4234-8234-123456789abc', smartId: 'LIB-42' })).toBe('LIB-42');
    expect(formatAlumniExportId({ id: '12345678-1234-4234-8234-123456789abc' })).toBe('12345678');
    expect(formatAlumniExportId({ id: 'abcdef12-1234-4234-8234-123456789abc' })).toBe('ABCDEF12');
    expect(formatAlumniExportId({ id: 'ALM-101' })).toBe('ALM-101');
  });
});
