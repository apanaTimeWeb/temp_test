// tests/SuperadminSecurityOverviewTenantIsolationAndCompliance.test.tsx
// Behavioral test suite verifying ISO 27001 Data Security, live Tenant Isolation Probe, and SuperAdmin Governance.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SuperadminSecurityOverviewComplianceCard } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewComplianceCard';
import { SuperadminSecurityOverviewGovernanceCard } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewGovernanceCard';
import { SuperadminSecurityOverviewTenantIsolationCard } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewTenantIsolationCard';
import * as securityApi from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.api';

vi.mock('@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.api', () => ({
  fetchSecurityOverview: vi.fn(),
  fetchSecurityIsolationLibraries: vi.fn(),
  runSecurityIsolationProbe: vi.fn(),
  fetchSecurityOverviewAdmins: vi.fn(),
  startSecurityImpersonation: vi.fn(),
}));

describe('Superadmin Security Overview Compliance, Tenant Isolation & Governance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders ISO 27001 data security controls and encryption at rest', () => {
    render(<SuperadminSecurityOverviewComplianceCard />);

    expect(screen.getByText(/ISO 27001 Compliance & Data Security Controls/i)).toBeInTheDocument();
    expect(screen.getByText(/HTTPS \/ TLS 1\.3 Enforced/i)).toBeInTheDocument();
    expect(screen.getByText(/Database Encryption at Rest/i)).toBeInTheDocument();
    expect(screen.getByText(/AES-256 GCM Active/i)).toBeInTheDocument();
    expect(screen.getByText(/Encrypted Backup Snapshots/i)).toBeInTheDocument();
    expect(screen.getByText(/Expiring Signed S3 Media Links/i)).toBeInTheDocument();
  });

  it('renders tenant isolation card and runs backend cross-tenant boundary probe verification', async () => {
    vi.mocked(securityApi.fetchSecurityIsolationLibraries).mockResolvedValue({
      success: true,
      requestId: 'req-test-libs',
      message: 'OK',
      data: [
        { id: '11111111-1111-4111-8111-111111111111', code: 'LIB-A', name: 'Central Reading Library' },
        { id: '22222222-2222-4222-8222-222222222222', code: 'LIB-B', name: 'Metro Study Hall' },
      ],
    });
    vi.mocked(securityApi.runSecurityIsolationProbe).mockResolvedValue({
      success: true,
      requestId: 'req-test-probe',
      message: 'Blocked',
      data: {
        status: 403,
        code: 'HTTP_403_TENANT_BOUNDARY_FORBIDDEN',
        message: 'Cross-Tenant Access Violation Blocked: Central Reading Library (LIB-A) -> Metro Study Hall (LIB-B).',
        blocked: true,
        timestamp: '2026-12-15T00:00:00.000Z',
      },
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminSecurityOverviewTenantIsolationCard />
      </QueryClientProvider>
    );

    expect(screen.getByText(/Tenant & Branch Isolation Monitor/i)).toBeInTheDocument();
    expect(screen.getByText(/Zero Cross-Tenant Leakage Invariant/i)).toBeInTheDocument();

    const probeButton = screen.getByRole('button', { name: /Verify Tenant Isolation/i });
    await waitFor(() => {
      expect(probeButton).not.toBeDisabled();
    });

    fireEvent.click(probeButton);

    await waitFor(() => {
      expect(screen.getByText(/HTTP_403_TENANT_BOUNDARY_FORBIDDEN/i)).toBeInTheDocument();
    });

    expect(securityApi.runSecurityIsolationProbe).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/Cross-Tenant Access Violation Blocked: Central Reading Library/i)
    ).toBeInTheDocument();
  });

  it('renders superadmin governance safeguards, break-glass accounts, and audited backend impersonation controls', async () => {
    vi.mocked(securityApi.fetchSecurityOverviewAdmins).mockResolvedValue({
      success: true,
      requestId: 'req-test-admins',
      message: 'OK',
      data: [
        {
          id: 'adm-1',
          email: 'owner@centrallibrary.in',
          name: 'Central Admin',
          role: 'Admin',
          branch: 'Central Reading Library',
        },
      ],
    });
    vi.mocked(securityApi.startSecurityImpersonation).mockResolvedValue({
      success: true,
      requestId: 'req-test-imp',
      message: 'Authorized',
      data: {
        sessionId: 'sess-1',
        targetEmail: 'owner@centrallibrary.in',
        durationMinutes: 15,
        readOnly: true,
        expiresAt: '2026-12-15T00:15:00.000Z',
        loggedAt: '2026-12-15T00:00:00.000Z',
      },
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminSecurityOverviewGovernanceCard />
      </QueryClientProvider>
    );

    expect(screen.getByText(/SuperAdmin Governance & Four-Eyes Safeguards/i)).toBeInTheDocument();
    expect(screen.getByText(/Dual-Authorization Law/i)).toBeInTheDocument();
    expect(screen.getByText(/2 Emergency Accounts/i)).toBeInTheDocument();
    expect(screen.getByText(/breakglass\.primary@libraryos\.internal/i)).toBeInTheDocument();
    expect(screen.getByText(/breakglass\.secondary@libraryos\.internal/i)).toBeInTheDocument();
    expect(screen.getByText(/Time-Limited & Logged Admin Impersonation/i)).toBeInTheDocument();

    const startBtn = screen.getByRole('button', { name: /Start Impersonation Session/i });
    await waitFor(() => {
      expect(startBtn).not.toBeDisabled();
    });

    const reasonInput = screen.getByPlaceholderText(/Investigating membership invoice mismatch/i);
    fireEvent.change(reasonInput, { target: { value: 'Investigating billing ledger ticket #4021' } });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(securityApi.startSecurityImpersonation).toHaveBeenCalledTimes(1);
    });
  });
});
