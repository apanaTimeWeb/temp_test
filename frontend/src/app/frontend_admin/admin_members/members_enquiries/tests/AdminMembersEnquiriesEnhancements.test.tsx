import {
  ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS,
  buildEnquiriesScopeKey,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import AdminMembersEnquiriesBulkWhatsAppModal from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesBulkWhatsAppModal';
import AdminMembersEnquiriesDetailModal from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesDetailModal';
import AdminEnquiriesTable from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesTable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as urlConfig from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import enMessages from '@/app/frontend_admin/admin_members/members_enquiries/locales/admin_members_enquiries_en.json';
import hiMessages from '@/app/frontend_admin/admin_members/members_enquiries/locales/admin_members_enquiries_hi.json';
import { buildAdminEnquiriesExcel } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesExportHelpers';
import { resolveAdminMembersEnquiriesErrorMessage } from '@/app/frontend_admin/admin_members/members_enquiries/utils/resolveAdminMembersEnquiriesErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

const tEn = (key: string) => {
  const value = (enMessages.ADMIN_ENQUIRIES as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : key;
};

describe('Unit 4 — members_enquiries enhancements & regressions', () => {
  it('exports strictly _ROUTES and _API from url_config (Rule 11)', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_MEMBERS_ENQUIRIES_API',
      'ADMIN_MEMBERS_ENQUIRIES_ROUTES',
    ]);
  });

  it('masks raw network, timeout, 5xx, and internal backend error codes', () => {
    expect(resolveAdminMembersEnquiriesErrorMessage(new Error('Failed to fetch'), tEn)).toBe(
      enMessages.ADMIN_ENQUIRIES.ERRORS_NETWORK,
    );
    const abortErr = new Error('timed out');
    abortErr.name = 'AbortError';
    expect(resolveAdminMembersEnquiriesErrorMessage(abortErr, tEn)).toBe(
      enMessages.ADMIN_ENQUIRIES.ERRORS_TIMEOUT,
    );
    expect(
      resolveAdminMembersEnquiriesErrorMessage(
        new ApiResponseError('DB_TIMEOUT: trace', { statusCode: 500 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_ENQUIRIES.LOAD_FAILED);
    expect(
      resolveAdminMembersEnquiriesErrorMessage(
        new ApiResponseError('CRM_SCOPE_DENIED', { statusCode: 403 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_ENQUIRIES.LOAD_FAILED);
    expect(
      resolveAdminMembersEnquiriesErrorMessage(
        new ApiResponseError('Follow-up date must be valid.', { statusCode: 400 }),
        tEn,
      ),
    ).toBe('Follow-up date must be valid.');
    expect(
      resolveAdminMembersEnquiriesErrorMessage(
        new ApiResponseError('upstream timeout', { statusCode: 504 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_ENQUIRIES.ERRORS_TIMEOUT);
    expect(
      resolveAdminMembersEnquiriesErrorMessage(
        new ApiResponseError('socket hang up', { errorCode: 'NETWORK_ERROR' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_ENQUIRIES.ERRORS_NETWORK);
    expect(
      resolveAdminMembersEnquiriesErrorMessage(
        new ApiResponseError('relation "admin_enquiries" does not exist', { statusCode: 400 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_ENQUIRIES.LOAD_FAILED);
    expect(
      resolveAdminMembersEnquiriesErrorMessage(
        new ApiResponseError('QueryFailedError: violates constraint', { statusCode: 409 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_ENQUIRIES.LOAD_FAILED);
  });

  it('isolates query keys by userId and role while preserving backward-compatible base shape', () => {
    expect(
      ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.list({ branchId: 'br-1' }),
    ).toEqual([
      'admin',
      'members',
      'enquiries',
      'list',
      { libraryId: null, branchId: 'br-1' },
    ]);
    expect(
      buildEnquiriesScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).not.toBe(
      buildEnquiriesScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u2', role: 'library_owner' }),
    );
    expect(
      ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).toEqual([
      'admin',
      'members',
      'enquiries',
      'list',
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' },
    ]);
  });

  it('escapes HTML entities and neutralizes formula injection in Excel export', () => {
    const html = buildAdminEnquiriesExcel([
      {
        id: 'ENQ-XSS',
        name: '=cmd|calc & <script>alert("x")</script>',
        phone: '+919999999999',
        shift: 'Morning',
        status: 'New',
        handledBy: 'Admin',
        addedDate: '2026-12-19',
        avatar: 'CM',
      },
    ]);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&amp;');
    expect(html).toContain('&#39;=');
  });

  it('renders native accessible progress bar inside BulkWhatsAppModal', () => {
    render(
      <AdminMembersEnquiriesBulkWhatsAppModal
        isOpen
        onClose={() => {}}
        enquiries={[
          {
            id: 'ENQ-1',
            name: 'Riya',
            phone: '9876543210',
            shift: 'Morning',
            status: 'New',
            handledBy: 'Admin',
            addedDate: '2026-12-19',
            avatar: 'RI',
          },
        ]}
      />,
    );
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-label')).toContain('WhatsApp sending progress');
  });

  it('keeps EN and HI ADMIN_ENQUIRIES locale key sets in 1:1 parity', () => {
    expect(Object.keys(hiMessages.ADMIN_ENQUIRIES).sort()).toEqual(
      Object.keys(enMessages.ADMIN_ENQUIRIES).sort(),
    );
  });

  it('shows Convert to Member action only for Visited and Interested enquiries with encoded query params', () => {
    const base = {
      shift: 'Morning',
      handledBy: 'Admin',
      addedDate: '2026-12-19',
      avatar: 'EN',
    };
    const enquiries = [
      { ...base, id: 'e-new', name: 'New Lead', phone: '9000000001', status: 'New' as const },
      { ...base, id: 'e-vis', name: 'Asha Rao', phone: '9876543210', status: 'Visited' as const },
      { ...base, id: 'e-int', name: 'Vikram Dev', phone: '+91 9811112222', status: 'Interested' as const },
      { ...base, id: 'e-con', name: 'Converted Lead', phone: '9000000002', status: 'Converted' as const },
      { ...base, id: 'e-lost', name: 'Lost Lead', phone: '9000000003', status: 'Lost' as const },
    ];

    const expectedAshaHref = '/admin/admin_members/members_directory?view=add&name=Asha%20Rao&phone=9876543210';
    const expectedVikramHref = '/admin/admin_members/members_directory?view=add&name=Vikram%20Dev&phone=%2B91%209811112222';
    expect(urlConfig.ADMIN_MEMBERS_ENQUIRIES_ROUTES.CONVERT_TO_MEMBER('Asha Rao', '9876543210')).toBe(expectedAshaHref);

    const { unmount } = render(<AdminEnquiriesTable enquiries={enquiries} onSelectEnquiry={() => {}} />);
    expect(screen.getByRole('link', { name: 'Convert Asha Rao to member' }).getAttribute('href')).toBe(expectedAshaHref);
    expect(screen.getByRole('link', { name: 'Convert Vikram Dev to member' }).getAttribute('href')).toBe(expectedVikramHref);
    expect(screen.queryByRole('link', { name: 'Convert New Lead to member' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Convert Converted Lead to member' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Convert Lost Lead to member' })).toBeNull();
    unmount();

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { rerender } = render(
      <QueryClientProvider client={qc}>
        <AdminMembersEnquiriesDetailModal isOpen onClose={() => {}} enquiry={enquiries[1]!} />
      </QueryClientProvider>,
    );
    expect(screen.getByRole('link', { name: /Convert to Member/i }).getAttribute('href')).toBe(expectedAshaHref);

    rerender(
      <QueryClientProvider client={qc}>
        <AdminMembersEnquiriesDetailModal isOpen onClose={() => {}} enquiry={enquiries[3]!} />
      </QueryClientProvider>,
    );
    expect(screen.queryByRole('link', { name: /Convert to Member/i })).toBeNull();
    qc.clear();
  });
});
