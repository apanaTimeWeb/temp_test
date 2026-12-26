import * as urlConfig from '@/app/frontend_admin/admin_assets/assets_register/config/admin_assets_register.url_config';
import {
  adminAssetsRegisterQueryKeys,
  buildAssetsRegisterScopeKey,
} from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.query_keys';
import enMessages from '@/app/frontend_admin/admin_assets/assets_register/locales/admin_assets_register_en.json';
import hiMessages from '@/app/frontend_admin/admin_assets/assets_register/locales/admin_assets_register_hi.json';
import { ADMIN_ASSETS_REGISTER_HTTP_STATUS } from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import {
  escapeAssetsCsvCell,
  escapeAssetsExcelCell,
} from '@/app/frontend_admin/admin_assets/assets_register/utils/adminAssetsRegisterSpreadsheet';
import { resolveAdminAssetsRegisterErrorMessage } from '@/app/frontend_admin/admin_assets/assets_register/utils/resolveAdminAssetsRegisterErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { StatusCodes } from 'http-status-codes';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AdminAssetsRegisterDetailModal } from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterDetailModal';
import { AdminAssetsRegisterEditModal } from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterEditModal';
import { AdminAssetsRegisterDeleteDialog } from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterDeleteDialog';
import { fireEvent } from '@testing-library/react';
import { ADMIN_ASSET_REGISTER_FIXTURES } from '@/app/frontend_admin/admin_assets/assets_register/mocks/fixtures/admin_assets_register.fixtures';

function flatten(obj: Record<string, unknown>, prefix = '', out: Record<string, unknown> = {}) {
  for (const [key, val] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      flatten(val as Record<string, unknown>, full, out);
    } else {
      out[full] = val;
    }
  }
  return out;
}

describe('Admin Assets Register Enhancements', () => {
  it('exposes only typed ROUTES and API constants in url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_ASSETS_REGISTER_API',
      'ADMIN_ASSETS_REGISTER_ROUTES',
    ]);
    expect(urlConfig.ADMIN_ASSETS_REGISTER_ROUTES.root).toBe('/admin/admin_assets/assets_register');
    expect(urlConfig.ADMIN_ASSETS_REGISTER_API.list).toBe('/api/v1/admin/assets');
    expect(urlConfig.ADMIN_ASSETS_REGISTER_API.kpis).toBe('/api/v1/admin/assets/kpis');
    expect(urlConfig.ADMIN_ASSETS_REGISTER_API.updateAmc('asset/1')).toBe(
      '/api/v1/admin/assets/asset%2F1/amc',
    );
  });

  it('escapes HTML entities and neutralizes formula payloads while preserving plain signed decimals', () => {
    expect(escapeAssetsExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeAssetsExcelCell('<img src=x onerror="x">&\'y\'')).toBe(
      '&lt;img src=x onerror=&quot;x&quot;&gt;&amp;&#39;y&#39;',
    );
    expect(escapeAssetsExcelCell('-1500.75')).toBe('-1500.75');
    expect(escapeAssetsExcelCell(-10)).toBe('-10');
    expect(escapeAssetsCsvCell('\t+cmd|calc')).toBe('"\'\t+cmd|calc"');
    expect(escapeAssetsCsvCell('-25.00')).toBe('"-25.00"');
    expect(escapeAssetsCsvCell('AC "Main"')).toBe('"AC ""Main"""');
  });

  it('sanitizes unsafe internal error messages while mapping timeout and network errors', () => {
    const dict = {
      network: 'Network error localized',
      timeout: 'Timeout error localized',
      generic: 'Generic assets failure',
    };
    expect(
      resolveAdminAssetsRegisterErrorMessage(
        new ApiResponseError('Prisma error: relation assets missing', { statusCode: 500 }),
        dict,
      ),
    ).toBe(dict.generic);
    expect(
      resolveAdminAssetsRegisterErrorMessage(
        new ApiResponseError('Request aborted', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe(dict.timeout);
    expect(
      resolveAdminAssetsRegisterErrorMessage(
        new ApiResponseError('Connection reset', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe(dict.network);
    expect(
      resolveAdminAssetsRegisterErrorMessage(
        new ApiResponseError('Asset code already exists for this branch.', { statusCode: 409 }),
        dict,
      ),
    ).toBe('Asset code already exists for this branch.');
    expect(resolveAdminAssetsRegisterErrorMessage(new Error('Failed to fetch'), dict)).toBe(
      dict.network,
    );
  });

  it('isolates query keys and scope keys across role, library, branch, and user', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'admin', libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1' };
    const scopeC = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };

    expect(buildAssetsRegisterScopeKey(scopeA)).not.toBe(buildAssetsRegisterScopeKey(scopeB));
    expect(buildAssetsRegisterScopeKey(scopeA)).not.toBe(buildAssetsRegisterScopeKey(scopeC));
    expect(adminAssetsRegisterQueryKeys.list(scopeA, { tab: 'ALL' })).not.toEqual(
      adminAssetsRegisterQueryKeys.list(scopeB, { tab: 'ALL' }),
    );
    expect(adminAssetsRegisterQueryKeys.kpis(scopeA)).not.toEqual(
      adminAssetsRegisterQueryKeys.kpis(scopeC),
    );
  });

  it('keeps EN and HI submodule locale keys in exact parity', () => {
    const enFlat = flatten(enMessages.ADMIN_ASSETS_REGISTER as Record<string, unknown>);
    const hiFlat = flatten(hiMessages.ADMIN_ASSETS_REGISTER as Record<string, unknown>);
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(hiFlat).sort());
    expect(enFlat['ERROR_NETWORK']).toBeTruthy();
    expect(enFlat['ERROR_TIMEOUT']).toBeTruthy();
    expect(hiFlat['ERROR_NETWORK']).toBeTruthy();
    expect(hiFlat['ERROR_TIMEOUT']).toBeTruthy();
    expect(enFlat['MODAL_ADD.REGISTERING']).toBeTruthy();
    expect(hiFlat['MODAL_ADD.REGISTERING']).toBeTruthy();
    expect(enFlat['MODAL_AMC.UPDATING']).toBeTruthy();
    expect(hiFlat['MODAL_AMC.UPDATING']).toBeTruthy();
  });

  it('uses StatusCodes, scopes KPI fetch by branchId, and does not conflate warrantyExpiringSoonCount with maintenanceRequiredCount', async () => {
    expect(ADMIN_ASSETS_REGISTER_HTTP_STATUS.OK).toBe(StatusCodes.OK);
    expect(ADMIN_ASSETS_REGISTER_HTTP_STATUS.CONFLICT).toBe(StatusCodes.CONFLICT);

    vi.resetModules();
    const apiFetchMock = vi.fn().mockResolvedValueOnce({
      success: true,
      message: 'ADMIN.ASSETS.KPIS_RETRIEVED',
      requestId: 'req-kpi-1',
      statusCode: 200,
      data: {
        totalAssets: 5,
        totalPurchaseCostMinor: '100000',
        activeAmcCount: 2,
        maintenanceRequiredCount: 99,
        underRepairCount: 1,
      },
    });
    vi.doMock('@/lib/api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/lib/api')>();
      return { ...actual, apiFetch: apiFetchMock };
    });

    const { fetchAdminAssetsKpis } = await import(
      '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.api'
    );
    const kpis = await fetchAdminAssetsKpis('br-123');
    expect(String(apiFetchMock.mock.calls[0]?.[0] ?? '')).toBe('/api/v1/admin/assets/kpis?branchId=br-123');
    expect(kpis.warrantyExpiringSoonCount).toBe(0);
    vi.doUnmock('@/lib/api');
  });

  it('renders localized enums, lastServiceDate, displayValue fallbacks, and accessible action buttons in detail modal', () => {
    const asset = ADMIN_ASSET_REGISTER_FIXTURES[0]!;
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminAssetsRegisterDetailModal
          asset={{ ...asset, lastServiceDate: '2026-08-10', category: 'AC_HVAC', status: 'MAINTENANCE_REQUIRED', amcStatus: 'ACTIVE_AMC' }}
          isOpen={true}
          onClose={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('Air Conditioners (AC / HVAC)')).toBeInTheDocument();
    expect(screen.getByText('Service Overdue')).toBeInTheDocument();
    expect(screen.getByText('Active AMC')).toBeInTheDocument();
    expect(screen.getByText('Last Serviced:')).toBeInTheDocument();
    expect(screen.getByText(/10 Aug 2026/)).toBeInTheDocument();
    expect(screen.getByTestId('admin-asset-edit-btn')).toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('admin-asset-delete-btn')).toHaveClass('min-h-11', 'focus-visible:ring-2');
  });

  it('suppresses raw 5xx messages and submits vendor/warranty/purchaseCostMinor from localized EditModal & DeleteDialog', async () => {
    const dict = { network: 'Net', timeout: 'Timeout', generic: 'Generic safe error' };
    expect(
      resolveAdminAssetsRegisterErrorMessage(new ApiResponseError('Unexpected driver quirk', { statusCode: 500 }), dict),
    ).toBe(dict.generic);

    const onSubmit = vi.fn().mockResolvedValue(true);
    const asset = ADMIN_ASSET_REGISTER_FIXTURES[0]!;
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminAssetsRegisterEditModal asset={asset} isOpen={true} isSubmitting={false} onClose={vi.fn()} onSubmit={onSubmit} />
      </NextIntlClientProvider>,
    );
    fireEvent.change(screen.getByLabelText('Vendor Name *'), { target: { value: 'BlueStar Care' } });
    fireEvent.change(screen.getByLabelText('Purchase Cost (Major Units) *'), { target: { value: '50000' } });
    fireEvent.click(screen.getByTestId('admin-asset-edit-save-btn'));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ assetId: asset.id, vendorName: 'BlueStar Care', purchaseCostMinor: '5000000' }),
    );

    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <AdminAssetsRegisterDeleteDialog assetCode="KB-AC-01" assetName="Daikin AC" isSubmitting={false} onCancel={vi.fn()} onConfirm={vi.fn()} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('संपत्ति KB-AC-01 हटाएं?')).toBeInTheDocument();
  });
});
