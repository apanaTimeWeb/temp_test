import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SuperadminSecurityAuditLogsMain from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/components/SuperadminSecurityAuditLogsMain';

vi.mock('@/app/frontend_superadmin/superadmin_security/security_audit_logs/api/superadmin_security_audit_logs.api', () => ({
  fetchSecurityAuditLogs: vi.fn(async () => ({
    total: 1,
    items: [
      {
        id: 'AUD-101',
        actorId: 'USR-SA-1',
        operation: 'ROLE_UPDATE',
        resourceType: 'ADMIN_ROLE',
        resourceId: 'ADM-42',
        occurredAt: '2026-12-15T10:00:00.000Z',
      },
    ],
  })),
}));

describe('SuperadminSecurityAuditLogsMain', () => {
  it('renders audit logs from live API response', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminSecurityAuditLogsMain />
      </QueryClientProvider>,
    );
    const roles = await screen.findAllByText('ROLE_UPDATE');
    expect(roles.length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('USR-SA-1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('ADM-42').length).toBeGreaterThanOrEqual(1);
  });
});
