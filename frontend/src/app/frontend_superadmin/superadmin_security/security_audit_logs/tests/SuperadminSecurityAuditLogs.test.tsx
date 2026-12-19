import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/locales/superadmin_security_audit_logs_en.json';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_API } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config';
import { SecurityAuditLogsResponseSchema } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/schemas/SuperadminSecurityAuditLogsSchema';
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
    meta: {
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
  })),
}));

describe('SuperadminSecurityAuditLogsMain', () => {
  it('enforces 1:1 endpoint prefix and validates payload schema at runtime', () => {
    expect(SUPERADMIN_SECURITY_AUDIT_LOGS_API.LIST).toBe('/api/v1/superadmin/security/audit-logs');
    const parsed = SecurityAuditLogsResponseSchema.safeParse({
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
      meta: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    expect(parsed.success).toBe(true);
  });

  it('renders audit logs from live API response', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <QueryClientProvider client={queryClient}>
          <SuperadminSecurityAuditLogsMain />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    const roles = await screen.findAllByText('ROLE_UPDATE');
    expect(roles.length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('USR-SA-1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('ADM-42').length).toBeGreaterThanOrEqual(1);
  });
});
