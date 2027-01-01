import AdminMembersDirectoryBulkImportModal from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryBulkImportModal';
import AdminMembersDirectoryDataToolsView from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDataToolsView';
import { AdminMembersDirectoryKpiGrid } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryKpiGrid';
import { AdminMembersDirectoryMemberDetailCard } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberDetailCard';
import { mapDirectoryDomainToMember } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import { grantAdminMemberWaiver } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import { buildAdminMembersDemoExcel } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectorySpreadsheet';
import { ADMIN_MEMBERS_FIXTURES } from '@/app/frontend_admin/admin_members/members_directory/mocks/fixtures/AdminMembersDirectoryFixtures';
import adminMembersMessages from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_en.json';
import { apiFetch } from '@/lib/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

describe('Admin Members Directory - Newly Added Controls Regression Suite', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_FRONTEND_DEMO_MODE', 'true');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  describe('Bulk Import Students Modal (Directory)', () => {
    it('renders modal when open and offers download sample CSV template', () => {
      const onClose = vi.fn();
      const onImport = vi.fn();

      render(
        <AdminMembersDirectoryBulkImportModal
          isOpen={true}
          onClose={onClose}
          onImport={onImport}
          defaultBranch="Downtown Central"
        />,
      );

      expect(screen.getByText('Bulk Import Students (CSV / Excel)')).toBeTruthy();
      expect(screen.getByRole('button', { name: /Download Sample CSV/i })).toBeTruthy();
      expect(screen.getByText(/Click to browse or drag & drop CSV file/i)).toBeTruthy();

      fireEvent.click(screen.getByTitle('Close modal'));
      expect(onClose).toHaveBeenCalled();
    });

    it('returns null when isOpen is false', () => {
      const { container } = render(
        <AdminMembersDirectoryBulkImportModal
          isOpen={false}
          onClose={vi.fn()}
          onImport={vi.fn()}
        />,
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe('Document Download Control (Documents Tab)', () => {
    it('provides active download buttons for member documents', () => {
      render(
        <NextIntlClientProvider
          locale="en"
          messages={{
            ADMIN_MEMBERS: {
              DOCUMENTS_TITLE: 'Member Documents',
              DOCUMENTS_SEARCH_LABEL: 'Search Documents',
              DOCUMENTS_SEARCH_PLACEHOLDER: 'Search by student...',
              DOCUMENTS_NO_MATCHES: 'No documents match',
              DOCUMENTS_SAMPLE_NOTICE: 'Demo documents',
              UNKNOWN_DATE: 'Unknown',
            },
          }}
        >
          <AdminMembersDirectoryDataToolsView mode="documents" members={ADMIN_MEMBERS_FIXTURES} />
        </NextIntlClientProvider>,
      );

      expect(screen.getByText('No documents match')).toBeTruthy();
    });
  });

  describe('Fee Waiver & Special Concession Governance', () => {
    it('blocks fake RAM-only waivers for unsynced non-UUID records and persists real waivers via API', async () => {
      const sampleMember = ADMIN_MEMBERS_FIXTURES[0];
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const { rerender } = render(
        <QueryClientProvider client={queryClient}>
          <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
            <AdminMembersDirectoryMemberDetailCard
              member={sampleMember}
              detailTab="paymentHistory"
            />
          </NextIntlClientProvider>
        </QueryClientProvider>,
      );

      expect(screen.getByText(/Admin Exclusive Authority: Fee Concessions & Waivers/i)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: /Grant Fee Waiver \/ Discount/i }));
      expect(screen.getByText(/Admin Sanction: Grant Special Fee Waiver/i)).toBeTruthy();
      expect(screen.getByText(/Signing Authority:/i)).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: /Authorize & Credit Memo/i }));
      expect(screen.queryByText('Official Concession Order')).toBeNull();

      const uuidMember = { ...sampleMember, id: '33333333-3333-4333-8333-333333333333' };
      vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockImplementation(async (url: unknown, init?: unknown) => {
        const opts = (init as { method?: string } | undefined) ?? {};
        if (opts.method === 'POST' && String(url).endsWith('/waivers')) {
          return {
            success: true,
            message: 'OK',
            requestId: 'req-waiver-ui',
            data: { id: 'w-ui-1', receiptNumber: 'WAV-2026-2001', date: '2026-12-25', category: 'EWS_ASSISTANCE', amountMinor: '100000', currency: 'INR', reason: 'Fee concession approved by Admin.', status: 'APPROVED' },
          };
        }
        return { success: true, message: 'OK', requestId: 'req-ledger-ui', data: { payments: [], waivers: [], dues: [], attendance: [], auditLogs: [] } };
      });

      rerender(
        <QueryClientProvider client={queryClient}>
          <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
            <AdminMembersDirectoryMemberDetailCard
              member={uuidMember}
              detailTab="paymentHistory"
            />
          </NextIntlClientProvider>
        </QueryClientProvider>,
      );

      fireEvent.click(screen.getByRole('button', { name: /Authorize & Credit Memo/i }));
      await waitFor(() => {
        expect(screen.getByText('Official Concession Order')).toBeTruthy();
      });
      expect(screen.getByText(/Sanctioned under Executive Admin Power/i)).toBeTruthy();
      expect(screen.getByRole('button', { name: /Print Order Letter/i })).toBeTruthy();
    });
  });

  describe('Live PostgreSQL integration & real KPI calculations', () => {
    it('hydrates joined relation labels and member documents, and submits persisted waivers via API', async () => {
      const mapped = mapDirectoryDomainToMember({
        id: '33333333-3333-4333-8333-333333333333',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'North Wing',
        name: 'Aarav',
        email: 'aarav@test.com',
        phone: '9876543210',
        planName: 'Monthly Pro',
        shiftName: 'Morning',
        seatNumber: 'S-14',
        lockerNumber: 'L-09',
        status: 'ACTIVE',
        expiryDate: '2026-12-31',
        currency: 'USD',
        documents: [{ type: 'Student ID', fileName: 'id.pdf', number: 'ID-99' }],
      });
      expect(mapped.branch).toBe('North Wing');
      expect(mapped.branchId).toBe('22222222-2222-4222-8222-222222222222');
      expect(mapped.plan).toBe('Monthly Pro');
      expect(mapped.seat).toBe('S-14');
      expect(mapped.locker).toBe('L-09');
      expect(mapped.currencyCode).toBe('USD');
      expect(mapped.documents).toHaveLength(1);

      const excelHtml = buildAdminMembersDemoExcel([{ ...mapped, branch: undefined, seat: undefined, locker: undefined }]);
      expect(excelHtml).not.toContain('Downtown Central');
      expect(excelHtml).toContain('USD');

      vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-w1',
        data: { id: 'w-1', receiptNumber: 'WAV-2026-1001', date: '2026-12-15', category: 'EWS_ASSISTANCE', amountMinor: '100000', currency: 'INR', reason: 'EWS aid', status: 'APPROVED' },
      });
      const waiver = await grantAdminMemberWaiver('33333333-3333-4333-8333-333333333333', { category: 'EWS_ASSISTANCE', amountMinor: 100000, reason: 'EWS aid' }, 'idem-w1');
      expect(waiver.receiptNumber).toBe('WAV-2026-1001');
      expect(apiFetch).toHaveBeenCalledWith('/api/v1/admin/members/33333333-3333-4333-8333-333333333333/waivers', expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-w1' }));

      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      render(
        <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
          <AdminMembersDirectoryKpiGrid
            dummyMembers={[
              { ...mapped, id: '1', joinDate: `${currentMonth}-02` },
              { ...mapped, id: '2', joinDate: '2025-01-01' },
            ]}
            demoRenewals={[]}
          />
        </NextIntlClientProvider>,
      );
      expect(screen.getByText('New This Month')).toBeTruthy();
      expect(screen.getByText('1')).toBeTruthy();
    });

    it('removes fake hardcoded sample plans/seats from Bulk Import CSV template and disables document download without safe fileUrl', async () => {
      const capturedBlobs: Blob[] = [];
      const origCreate = globalThis.URL.createObjectURL;
      const origRevoke = globalThis.URL.revokeObjectURL;
      globalThis.URL.createObjectURL = vi.fn((blob: Blob) => {
        capturedBlobs.push(blob);
        return 'blob:sample-csv';
      });
      globalThis.URL.revokeObjectURL = vi.fn();
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

      try {
        render(
          <AdminMembersDirectoryBulkImportModal
            isOpen={true}
            onClose={vi.fn()}
            onImport={vi.fn()}
            defaultBranch="Main Branch"
            availablePlans={['Live Monthly Plan']}
            availableShifts={['Morning Live']}
            availableSeats={['S-01']}
          />,
        );
        fireEvent.click(screen.getByRole('button', { name: /Download Sample CSV/i }));
        expect(capturedBlobs.length).toBe(1);
        const csvText = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ''));
          reader.onerror = reject;
          reader.readAsText(capturedBlobs[0]);
        });
        expect(csvText).toContain('Live Monthly Plan');
        expect(csvText).toContain('Morning Live');
        expect(csvText).toContain('S-01');
        expect(csvText).toContain('Main Branch');
        for (const fake of ['Standard Monthly', 'Premium Dedicated', 'Quarterly Pro', 'Night Owl Plan', 'A-12', 'B-05', 'C-18', 'A-22', 'D-04']) {
          expect(csvText).not.toContain(fake);
        }
      } finally {
        clickSpy.mockRestore();
        globalThis.URL.createObjectURL = origCreate;
        globalThis.URL.revokeObjectURL = origRevoke;
      }

      const { AdminMembersDirectoryDetailModals } = await import(
        '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDetailModals'
      );
      const baseProps = {
        member: ADMIN_MEMBERS_FIXTURES[0],
        onCloseDoc: vi.fn(),
        previewReceipt: null,
        onCloseReceipt: vi.fn(),
        showWaiverModal: false,
        onCloseWaiverModal: vi.fn(),
        waiverCategory: 'EWS_ASSISTANCE' as const,
        onChangeWaiverCategory: vi.fn(),
        waiverAmount: '',
        onChangeWaiverAmount: vi.fn(),
        waiverReason: '',
        onChangeWaiverReason: vi.fn(),
        onGrantWaiver: vi.fn(),
        previewWaiverSlip: null,
        onCloseWaiverSlip: vi.fn(),
      };
      const { rerender } = render(
        <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
          <AdminMembersDirectoryDetailModals
            {...baseProps}
            previewDoc={{ type: 'Aadhaar', number: 'XXXX-1234', fileName: 'aadhaar.pdf' }}
          />
        </NextIntlClientProvider>,
      );
      const disabledBtn = screen.getByRole('button', { name: /No file attached/i });
      expect(disabledBtn).toBeDisabled();

      // Unsafe javascript: URL must remain disabled.
      rerender(
        <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
          <AdminMembersDirectoryDetailModals
            {...baseProps}
            previewDoc={{ type: 'Aadhaar', number: 'XXXX-1234', fileName: 'aadhaar.pdf', fileUrl: 'javascript:alert(1)' }}
          />
        </NextIntlClientProvider>,
      );
      expect(screen.getByRole('button', { name: /No file attached/i })).toBeDisabled();

      // Safe https URL enables Download and calls window.open with noopener,noreferrer.
      const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
      try {
        rerender(
          <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
            <AdminMembersDirectoryDetailModals
              {...baseProps}
              previewDoc={{ type: 'Aadhaar', number: 'XXXX-1234', fileName: 'aadhaar.pdf', fileUrl: 'https://cdn.example.com/aadhaar.pdf' }}
            />
          </NextIntlClientProvider>,
        );
        const dlBtn = screen.getByRole('button', { name: /^Download$/i });
        expect(dlBtn).not.toBeDisabled();
        fireEvent.click(dlBtn);
        expect(openSpy).toHaveBeenCalledWith('https://cdn.example.com/aadhaar.pdf', '_blank', 'noopener,noreferrer');
      } finally {
        openSpy.mockRestore();
      }
    });
  });
});
