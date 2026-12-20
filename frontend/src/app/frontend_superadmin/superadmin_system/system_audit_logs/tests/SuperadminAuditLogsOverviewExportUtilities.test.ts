// RESPONSIBILITY: Define source-level test coverage for system audit logs using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_system/system_audit_logs/tests/SuperadminAuditLogsOverviewExportUtilities.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { buildSuperadminAuditLogsSampleCsv } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/utils/SuperadminAuditLogsOverviewExportUtilities';

describe('buildSuperadminAuditLogsSampleCsv', () => {
  it('labels the data as sample and serializes quotes/newlines safely', () => {
    const csv = buildSuperadminAuditLogsSampleCsv([{
      id: 'SAMPLE-001', time: 'Sample timestamp', user: '=HYPERLINK("x")', entity: 'Subscription',
      target: 'Demo, A', action: 'Created', ip: '192.0.2.1', detail: 'line 1\nline "2"',
    }]);
    expect(csv).toContain('Platform security audit logs export.');
    expect(csv).toContain("'=HYPERLINK(\"\"x\"\")");
    expect(csv).toContain('"Demo, A"');
    expect(csv).toContain('"line 1\nline ""2"""');
  });

  it('exports a valid header and supports an empty result set', () => {
    const csv = buildSuperadminAuditLogsSampleCsv([]);
    expect(csv).toContain('"id","time","user","entity","target","action","ip","detail"');
    expect(csv.split('\r\n')).toHaveLength(2);
  });
  it('accepts localized notice labels while retaining stable CSV field identifiers', () => {
    const csv = buildSuperadminAuditLogsSampleCsv([], { noticeHeader: 'सूचना', noticeText: 'केवल नमूना' });
    expect(csv).toContain('सूचना');
    expect(csv).toContain('केवल नमूना');
    expect(csv).toContain('\"id\",\"time\",\"user\"');
  });
  it('prefixes leading tab and carriage-return formula vectors', () => {
    const csv = buildSuperadminAuditLogsSampleCsv([{
      id: 'SAFE-TAB', time: 't', user: '\tcmd', entity: 'E',
      target: '\rcmd', action: 'Created', ip: '127.0.0.1', detail: 'ok',
    }]);
    expect(csv).toContain('"\'\tcmd"');
    expect(csv).toContain('"\'\rcmd"');
  });
});
