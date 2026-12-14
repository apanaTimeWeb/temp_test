import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS', () => {
  it('scopes list and enquiries keys by libraryId', () => {
    const k1 = MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.list('lib-1');
    const k2 = MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.list('lib-2');
    const e1 = MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.enquiries('lib-1');
    const k3 = MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(e1).toEqual(['manager', 'accounts_assets', 'seat_gap_report', 'enquiries', 'lib-1']);
  });
});
