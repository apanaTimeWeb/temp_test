import {
  parseManagerGroupAdmissionCsv,
  sanitizeManagerGroupAdmissionCsvCell,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionCsv';
import { describe,expect,it } from 'vitest';

describe('ManagerMembersGroupAdmissionCsv', () => {
  it('neutralizes spreadsheet formula prefixes, including leading whitespace/control characters', () => {
    for (const value of ['=1+1', '+cmd', '-1+2', '@SUM(A1:A2)', '  =1+1', '\t=1+1', '\uFEFF=1+1']) {
      expect(sanitizeManagerGroupAdmissionCsvCell(value)).toMatch(/^"'/);
    }
  });
  it('preserves ordinary values and correctly escapes CSV quotes', () => {
    expect(sanitizeManagerGroupAdmissionCsvCell('Ada Lovelace')).toBe('"Ada Lovelace"');
    expect(sanitizeManagerGroupAdmissionCsvCell('O"Brien, Jr')).toBe('"O""Brien, Jr"');
    expect(sanitizeManagerGroupAdmissionCsvCell('')).toBe('""');
  });
  it('parses RFC-4180 CSV rows with quoted commas, escaped quotes, BOM, and CRLF', () => {
    const parsed = parseManagerGroupAdmissionCsv(
      '\uFEFFName,Phone,Email,Plan,Shift\r\n"Riya ""R""",9876543210,riya@example.com,"Patna, Bihar",Morning\r\n',
    );
    expect(parsed).toHaveLength(2);
    expect(parsed[1]).toEqual(['Riya "R"', '9876543210', 'riya@example.com', 'Patna, Bihar', 'Morning']);
  });
});
