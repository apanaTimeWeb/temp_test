'use client';

import { resolveAdminMembersCouponsErrorMessage } from '@/app/frontend_admin/admin_members/members_coupons/utils/resolveAdminMembersCouponsErrorMessage';
import { AdminCouponsDialog } from '@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsDialog';
import { AdminMembersCouponsEditDialog } from '@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsEditDialog';
import AdminCouponsOverviewSection, {
  formatAdminCouponsDate,
  formatAdminCouponsDiscount,
} from '@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsOverviewSection';
import {
  ADMIN_COUPONS_STATUS_VALUES,
  ADMIN_COUPONS_UNKNOWN_STATUS,
} from '@/app/frontend_admin/admin_members/members_coupons/constants/admin_members_coupons.constants';
import {
  useAdminCouponsKpisQuery,
  useAdminCouponsListQuery,
  useAdminCouponsMutations,
  useAdminMembersCouponsState,
} from '@/app/frontend_admin/admin_members/members_coupons/hooks/useAdminMembersCouponsPageHooks';
import type {
  AdminCouponsCoupon,
  AdminCouponsFormOutput,
} from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import type {
  AdminCouponsCreateDialogIntent,
  AdminCouponsCreateDialogProps,
} from '@/app/frontend_admin/admin_members/members_coupons/types/AdminMembersCouponsComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import type { DataGridCellParams, DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { displayValue } from '@/lib/display_value';
import { Building2, Pencil, Power, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export { AdminCouponsDialog };
export type { AdminCouponsCreateDialogProps };

/** Owns the live Coupons route query and mutations. */
export default function AdminCouponsPage() {
  const t = useTranslations('ADMIN_COUPONS');
  const locale = useLocale();
  const { showForm, setShowForm } = useAdminMembersCouponsState();
  const [dialogIntent, setDialogIntent] = useState<AdminCouponsCreateDialogIntent>('create');
  const [couponToDelete, setCouponToDelete] = useState<AdminCouponsCoupon | null>(null);
  const [couponToEdit, setCouponToEdit] = useState<AdminCouponsCoupon | null>(null);
  const couponsQuery = useAdminCouponsListQuery();
  const { createMutation, updateMutation, deleteMutation } = useAdminCouponsMutations();
  const coupons = useMemo(() => couponsQuery.data ?? [], [couponsQuery.data]);
  const { branches, selectedBranch, isAllBranches } = useAdminBranch();
  const branchNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of branches) map.set(b.id.trim().toLowerCase(), b.name);
    return map;
  }, [branches]);
  const resolveBranchLabel = useCallback((raw?: string | null) => {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) return 'All Branches';
    return branchNameById.get(trimmed.toLowerCase()) ?? trimmed;
  }, [branchNameById]);
  const couponsKpisQuery = useAdminCouponsKpisQuery(isAllBranches ? undefined : selectedBranch?.id);

  const visibleCoupons = useMemo(() => {
    if (isAllBranches || !selectedBranch) return coupons;
    const sName = selectedBranch.name.trim().toLowerCase();
    const sId = selectedBranch.id.trim().toLowerCase();
    return coupons.filter((c) => {
      const b = (c.branchApplicability ?? '').trim().toLowerCase();
      if (!b || b === 'all' || b === 'all branches') return true;
      return b.split(',').some((tok) => {
        const t = tok.trim();
        return t === sName || t === sId;
      });
    });
  }, [coupons, isAllBranches, selectedBranch]);

  const handleCreateDemoCoupon = useCallback(
    (values: AdminCouponsFormOutput) => {
      createMutation.mutate(
        {
          code: values.code.trim().toUpperCase(),
          discountType: values.type === 'Percent' ? 'PERCENT' : 'FLAT',
          discountValue: Math.round(values.discount),
          maxUses: values.maxUses,
          ...(values.validFrom ? { validFrom: values.validFrom } : {}),
          validUntil: values.expiry,
          branchApplicability: values.branchApplicability || 'All Branches',
        },
        {
          onSuccess: (created) => {
            toast.success(t('DEMO_COUPON_CREATED', { code: created.code }), { id: 'admin-coupons-created' });
            setShowForm(false);
          },
          onError: (err) => {
            toast.error(resolveAdminMembersCouponsErrorMessage(err, (k) => t(k), 'CREATE_FAILED'), { id: 'admin-coupons-mutations-unavailable' });
          },
        }
      );
    },
    [createMutation, setShowForm, t],
  );

  const confirmDeleteCoupon = useCallback(() => {
    if (!couponToDelete || deleteMutation.isPending) return;
    const target = couponToDelete;
    deleteMutation.mutate(target.id, {
      onSuccess: () => {
        toast.success(t('DEMO_COUPON_DELETED', { code: target.code }), { id: 'admin-coupons-deleted' });
        setCouponToDelete(null);
      },
      onError: (err) => {
        toast.error(resolveAdminMembersCouponsErrorMessage(err, (k) => t(k), 'DELETE_FAILED'), { id: 'admin-coupons-mutations-unavailable' });
      },
    });
  }, [couponToDelete, deleteMutation, t]);

  const openCreateDialog = () => {
    setDialogIntent('create');
    setShowForm(true);
  };

  const handleToggleCoupon = useCallback((target: AdminCouponsCoupon) => {
    const nextApiStatus = target.status === 'Active' ? 'DISABLED' : 'ACTIVE';
    updateMutation.mutate(
      { id: target.id, payload: { status: nextApiStatus } },
      {
        onSuccess: () => { toast.success(`Coupon ${target.code} updated to ${nextApiStatus}.`, { id: 'admin-coupons-toggled' }); },
        onError: (err) => { toast.error(resolveAdminMembersCouponsErrorMessage(err, (k) => t(k), 'UPDATE_FAILED'), { id: 'admin-coupons-toggle-error' }); },
      },
    );
  }, [t, updateMutation]);

  const columns = useMemo<readonly DataGridColumn<AdminCouponsCoupon>[]>(() => [
    { field: 'code', headerName: t('COLUMN_CODE'), flex: 1.5, minWidth: 150, sortable: true },
    {
      field: 'discount',
      headerName: t('COLUMN_DISCOUNT'),
      flex: 1,
      minWidth: 120,
      sortable: true,
      valueFormatter: ({ data }) => formatAdminCouponsDiscount(data, locale, t('DISCOUNT_SUFFIX')),
    },
    {
      field: 'usedCount',
      headerName: t('COLUMN_USAGE'),
      flex: 1,
      minWidth: 120,
      sortable: true,
      valueFormatter: ({ data }) => `${displayValue(data.usedCount)}/${displayValue(data.maxUses)}`,
    },
    {
      field: 'branchApplicability',
      headerName: 'Applicable Branch',
      flex: 1.2,
      minWidth: 150,
      sortable: true,
      cellRenderer: ({ data }) => {
        const rawBranch = data.branchApplicability || 'All Branches';
        const isGlobal = !rawBranch || ['all', 'all branches'].includes(rawBranch.trim().toLowerCase());
        const branchLabel = isGlobal ? 'All Branches' : resolveBranchLabel(rawBranch);
        const badgeClass = isGlobal ? 'border-info bg-info-bg text-info-text' : 'border-border-focus bg-primary-subtle text-primary-text';
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
            <Building2 size={12} aria-hidden="true" />
            {branchLabel}
          </span>
        );
      },
    },
    {
      field: 'expiry',
      headerName: t('COLUMN_EXPIRY'),
      flex: 1,
      minWidth: 120,
      sortable: true,
      valueFormatter: ({ data }) => formatAdminCouponsDate(data.expiry, locale),
    },
    {
      field: 'status',
      headerName: t('COLUMN_STATUS'),
      flex: 1,
      minWidth: 120,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminCouponsCoupon>) => {
        const status = ADMIN_COUPONS_STATUS_VALUES.find((candidate) => candidate === params.value) ?? ADMIN_COUPONS_UNKNOWN_STATUS;
        const className =
          status === 'Active'
            ? 'bg-success-bg text-success-text'
            : status === 'Expired'
              ? 'bg-danger-bg text-danger-text'
              : status === 'Exhausted'
                ? 'bg-warning-bg text-warning-text'
                : 'bg-surface-highlight text-text-secondary';
        return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>{t(`STATUS_${status.toUpperCase()}`)}</span>;
      },
    },
    {
      headerName: t('COLUMN_ACTIONS'),
      minWidth: 175,
      sortable: false,
      cellRenderer: ({ data }) => {
        const canToggle = data.status === 'Active' || data.status === 'Disabled';
        const nextApiStatus = data.status === 'Active' ? 'DISABLED' : 'ACTIVE';
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              title={`Edit ${data.code}`}
              aria-label={`Edit coupon ${data.code}`}
              disabled={updateMutation.isPending}
              onClick={() => setCouponToEdit(data)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              <Pencil size={17} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              title={canToggle ? (data.status === 'Active' ? `Disable ${data.code}` : `Activate ${data.code}`) : `${data.status} coupons cannot be toggled`}
              aria-label={data.status === 'Active' ? `Disable coupon ${data.code}` : `Activate coupon ${data.code}`}
              disabled={updateMutation.isPending || !canToggle}
              onClick={() => handleToggleCoupon(data)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              <Power size={17} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              title={t('DEMO_DELETE_COUPON_TITLE', { code: data.code })}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-text-secondary hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:text-text-disabled"
              aria-label={t('DELETE_DEMO_COUPON_LABEL', { code: data.code })}
              onClick={() => setCouponToDelete(data)}
            >
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ], [locale, t, updateMutation.isPending, handleToggleCoupon, resolveBranchLabel]);

  return (
    <>
      <div className="space-y-6">
        <AdminCouponsOverviewSection
          onCreateCoupon={openCreateDialog}
          onEditCoupon={setCouponToEdit}
          onToggleCoupon={handleToggleCoupon}
          onDeleteCoupon={setCouponToDelete}
          isMutating={updateMutation.isPending || deleteMutation.isPending}
          coupons={visibleCoupons}
          columns={columns}
          isError={couponsQuery.isError}
          isPending={couponsQuery.isPending}
          onRetry={() => { void couponsQuery.refetch(); }}
          kpis={couponsKpisQuery.data}
        />
      </div>
      <AdminCouponsDialog
        open={showForm}
        intent={dialogIntent}
        onOpenChange={setShowForm}
        onCreateDemoCoupon={handleCreateDemoCoupon}
        deleteOpen={couponToDelete !== null}
        couponCode={couponToDelete?.code ?? ''}
        couponUsedCount={couponToDelete?.usedCount ?? 0}
        onDeleteOpenChange={(open) => { if (!open) setCouponToDelete(null); }}
        onConfirmDelete={confirmDeleteCoupon}
      />
      <AdminMembersCouponsEditDialog
        coupon={couponToEdit}
        isSaving={updateMutation.isPending}
        onClose={() => setCouponToEdit(null)}
        onSave={(payload) => {
          if (!couponToEdit) return;
          const target = couponToEdit;
          updateMutation.mutate(
            { id: target.id, payload },
            {
              onSuccess: () => {
                toast.success(`Coupon ${target.code} updated.`, { id: 'admin-coupons-edited' });
                setCouponToEdit(null);
              },
              onError: (err) => {
                toast.error(resolveAdminMembersCouponsErrorMessage(err, (k) => t(k), 'UPDATE_FAILED'), { id: 'admin-coupons-edit-error' });
              },
            },
          );
        }}
      />
    </>
  );
}
