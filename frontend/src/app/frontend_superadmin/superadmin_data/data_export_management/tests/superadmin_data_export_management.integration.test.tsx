// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/tests/superadmin_data_export_management.integration.test.tsx
/**
 * @file superadmin_data_export_management.integration.test.tsx
 * @description Integration tests for Tenant Export (Feature 4), Branch Export (Feature 5),
 * always-visible filter bar, honest CSV/JSON modal, authenticated download, and Zod schemas.
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_export_management/locales/superadmin_data_export_management_en.json';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  fetchExportOverview: vi.fn(),
  fetchExportJobs: vi.fn(),
  fetchExportTenants: vi.fn(),
  fetchExportBranches: vi.fn(),
  triggerDataExport: vi.fn(),
  cancelExportJob: vi.fn(),
  downloadExportJob: vi.fn(),
}));

vi.mock('@/app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.api', () => mocks);

import {
  MOCK_EXPORT_OVERVIEW,
  MOCK_EXPORT_JOBS,
  MOCK_EXPORT_TENANTS,
  MOCK_EXPORT_BRANCHES,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/mocks/fixtures/superadmin_data_export_management.fixtures';
import { SuperadminDataExportManagementHarness } from '@/app/frontend_superadmin/superadmin_data/data_export_management/tests/harness/SuperadminDataExportManagementHarness';
import { SuperadminDataExportManagementMain } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementMain';

function renderView() {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <SuperadminDataExportManagementHarness>
        <SuperadminDataExportManagementMain />
      </SuperadminDataExportManagementHarness>
    </NextIntlClientProvider>,
  );
}

describe('SuperadminDataExportManagement Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchExportOverview.mockResolvedValue(MOCK_EXPORT_OVERVIEW);
    mocks.fetchExportJobs.mockResolvedValue(MOCK_EXPORT_JOBS);
    mocks.fetchExportTenants.mockResolvedValue(MOCK_EXPORT_TENANTS);
    mocks.fetchExportBranches.mockResolvedValue(MOCK_EXPORT_BRANCHES);
    mocks.downloadExportJob.mockResolvedValue({ blob: new Blob(['a,b\n1,2\n']), fileName: 'EXP-2026-11-20-001.csv' });
  });

  it('renders Tenant and Branch Data Export cards with honest record labels', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Tenant Library Data Export/i })).toBeDefined();
      expect(screen.getByRole('heading', { name: /Branch-Specific Data Export/i })).toBeDefined();
      expect(screen.getByText(/Real Active Records:/i)).toBeDefined();
      expect(screen.getByText(/Real Branch Records:/i)).toBeDefined();
    });
  });

  it('renders Export Jobs & Download Center table and uses authenticated download button', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Export Jobs & Download Center/i })).toBeDefined();
      expect(screen.getByText('EXP-2026-11-20-001')).toBeDefined();
      expect(screen.getAllByText('Ready').length).toBeGreaterThan(0);
    });
    const downloadBtns = screen.getAllByRole('button', { name: /^Download$/i });
    expect(downloadBtns.length).toBeGreaterThan(0);
    fireEvent.click(downloadBtns[0]);
    await waitFor(() => {
      expect(mocks.downloadExportJob).toHaveBeenCalledWith('exp-job-001', 'EXP-2026-11-20-001.csv');
    });
  });

  it('keeps filter bar visible when there are zero jobs', async () => {
    mocks.fetchExportJobs.mockResolvedValue([]);
    renderView();
    await waitFor(() => {
      expect(screen.getByText(/No Export Jobs Yet/i)).toBeDefined();
      expect(screen.getByLabelText(/Filter export jobs by status/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /All Scopes/i })).toBeDefined();
    });
  });

  it('opens export modal with honest CSV/JSON formats and Reading Room entities only', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByText(/Export Library Tenant Data/i)).toBeDefined();
    });
    fireEvent.click(screen.getByText(/Export Library Tenant Data/i));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Configure Data Export Job/i })).toBeDefined();
      expect(screen.getByText(/Members & Subscriptions/i)).toBeDefined();
      expect(screen.getByText(/Seats Matrix/i)).toBeDefined();
      expect(screen.queryByText(/Encrypted ZIP/i)).toBeNull();
      expect(screen.queryByText(/SQL Database Dump/i)).toBeNull();
      expect(screen.queryByText(/Circulation/i)).toBeNull();
    });
  });

  it('validates honest CSV/JSON export request and response Zod schemas', async () => {
    const schemas = await import('@/app/frontend_superadmin/superadmin_data/data_export_management/schemas/superadmin_data_export_management.schemas');
    expect(
      schemas.CreateExportSchema.safeParse({
        scope: 'BRANCH',
        tenantId: '11111111-1111-4111-8111-111111111111',
        branchId: '',
        format: 'CSV',
        entities: ['members'],
        reason: 'Valid compliance export',
      }).success,
    ).toBe(false);
    expect(
      schemas.CreateExportSchema.safeParse({
        scope: 'TENANT',
        tenantId: '11111111-1111-4111-8111-111111111111',
        format: 'ENCRYPTED_ZIP',
        entities: ['members'],
        reason: 'Unsupported format must fail',
      }).success,
    ).toBe(false);
    expect(
      schemas.CreateExportSchema.safeParse({
        scope: 'TENANT',
        tenantId: '11111111-1111-4111-8111-111111111111',
        format: 'JSON',
        entities: ['members', 'seats'],
        reason: 'Valid JSON export',
      }).success,
    ).toBe(true);
    expect(
      schemas.TenantOptionResponseSchema.safeParse({
        libraryId: '11111111-1111-4111-8111-111111111111',
        name: 'Central Library',
        code: 'CEN',
        totalBranches: 2,
        recordCount: 16,
      }).success,
    ).toBe(true);
  });
});
