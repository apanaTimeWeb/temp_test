// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementTenantExportCard.tsx
'use client';

/**
 * @file SuperadminDataExportManagementTenantExportCard.tsx
 * @description Quick card for configuring and initiating Tenant-Specific Library Data Exports (Feature 4).
 */

import React from 'react';
import { Building, Download, ShieldCheck, Database } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TenantOption } from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';
import { formatNumberWithCommas } from '@/app/frontend_superadmin/superadmin_data/data_export_management/utils/superadmin_data_export_management_formatters';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface TenantExportCardProps {
  tenants: TenantOption[];
  onInitiateExport: (tenantId: string) => void;
}

export function SuperadminDataExportManagementTenantExportCard({
  tenants,
  onInitiateExport,
}: TenantExportCardProps) {
  const t = useTranslations('SUPERADMIN_DATA_EXPORT_MANAGEMENT');
  const [selectedTenantId, setSelectedTenantId] = React.useState<string>(
    tenants[0]?.id ?? ''
  );

  React.useEffect(() => {
    if (!selectedTenantId && tenants.length > 0) {
      setSelectedTenantId(tenants[0].id);
    }
  }, [tenants, selectedTenantId]);

  const currentTenant = tenants.find((t) => t.id === selectedTenantId) ?? tenants[0];

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-card flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="p-2.5 rounded-xl bg-info-bg text-info-text">
            <Building className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              {t('tenant_title')}
            </h2>
            <p className="text-xs text-text-secondary">
              {t('tenant_desc')}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1">
              {t('tenant_select_label')}
            </label>
            <SearchableCombobox
              options={tenants.map((tenant): ComboboxOption => ({
                value: tenant.id,
                label: tenant.name,
                subLabel: `${tenant.code} — ${tenant.totalBranches} ${t('branch_count_label')}`,
              }))}
              value={selectedTenantId}
              onChange={setSelectedTenantId}
              placeholder={t('tenant_select_placeholder')}
              searchPlaceholder={t('tenant_search_placeholder')}
              clearable={false}
              countLabel={t('tenant_count_label')}
            />
          </div>

          {currentTenant && (
            <div className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-text-secondary">
                <Database className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                <span>{t('tenant_active_records')}</span>
              </div>
              <span className="font-semibold text-text-primary font-mono tabular-nums">
                {formatNumberWithCommas(currentTenant.recordCount)}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-xs text-success-text">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('tenant_isolation_note')}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-border">
        <button
          type="button"
          onClick={() => onInitiateExport(selectedTenantId)}
          disabled={!selectedTenantId}
          className="group w-full min-h-11 inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-xl shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] motion-safe:transition-all motion-safe:duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <span className="p-1 rounded-md bg-surface text-primary-text border border-border motion-safe:group-hover:scale-110 motion-safe:transition-transform">
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <span>{t('tenant_export_btn')}</span>
        </button>
      </div>
    </div>
  );
}
