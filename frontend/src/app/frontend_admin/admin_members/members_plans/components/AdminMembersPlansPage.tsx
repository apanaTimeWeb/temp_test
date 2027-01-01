'use client';

import { resolveAdminMembersPlansErrorMessage } from '@/app/frontend_admin/admin_members/members_plans/utils/resolveAdminMembersPlansErrorMessage';
import AdminPlansDeleteDialog from '@/app/frontend_admin/admin_members/members_plans/components/AdminMembersPlansDeleteDialog';
import AdminPlansFormDialog from '@/app/frontend_admin/admin_members/members_plans/components/AdminMembersPlansFormDialog';
import { AdminMembersPlansKpiGrid } from '@/app/frontend_admin/admin_members/members_plans/components/AdminMembersPlansKpiGrid';
import { AdminMembersPlansPlanCard } from '@/app/frontend_admin/admin_members/members_plans/components/AdminMembersPlansPlanCard';
import { AdminMembersPlansPricingRuleSettings } from '@/app/frontend_admin/admin_members/members_plans/components/AdminMembersPlansPricingRuleSettings';
import { ADMIN_PLANS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import { useAdminPlans, useAdminPlansKpis, useAdminPlansMutations } from '@/app/frontend_admin/admin_members/members_plans/hooks/useAdminMembersPlansMain';
import type { AdminPlansFormValues, AdminPlansPlan } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import type { AdminPlansEmptyStateProps } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { printPlansCatalogHtml } from '@/app/frontend_admin/admin_members/members_plans/utils/adminMembersPlansPrintHtml';
import {
  exportPlansCsv,
  exportPlansExcel,
  formatAdminPlansPrice,
  removeAdminPlansDemoPlan,
  upsertAdminPlansDemoPlan,
} from '@/app/frontend_admin/admin_members/members_plans/utils/adminMembersPlansSpreadsheet';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { Download, FileSpreadsheet, Plus, Printer, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export { formatAdminPlansPrice, upsertAdminPlansDemoPlan, removeAdminPlansDemoPlan };

function getCurrencyMinorDivisor(currencyCode?: string): number {
  const safe = currencyCode && /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  const digits = new Intl.NumberFormat('en-IN', { style: 'currency', currency: safe }).resolvedOptions().maximumFractionDigits ?? 2;
  return 10 ** digits;
}

export default function AdminPlansPage() {
  const t = useTranslations('ADMIN_PLANS');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const locale = useLocale();
  const { selectedBranch, isAllBranches, branches } = useAdminBranch();
  const branchNameById = useMemo(() => new Map(branches.map((b) => [b.id.trim().toLowerCase(), b.name])), [branches]);
  const plansQuery = useAdminPlans(true);
  const plansKpisQuery = useAdminPlansKpis(true);
  const { createMutation, updateMutation, deleteMutation } = useAdminPlansMutations();
  const plans: AdminPlansPlan[] = useMemo(() => plansQuery.data ?? [], [plansQuery.data]);
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'Active' | 'Inactive'>('status', 'all', { validValues: ['all', 'Active', 'Inactive'] });

  const visiblePlans = useMemo(
    () =>
      plans.filter((plan) => {
        if (!isAllBranches && selectedBranch && plan.branchApplicability && plan.branchApplicability !== 'All Branches' && plan.branchApplicability !== 'ALL') {
          const bVal = plan.branchApplicability.trim().toLowerCase();
          const sName = selectedBranch.name.trim().toLowerCase();
          const sId = selectedBranch.id.trim().toLowerCase();
          if (bVal !== sName && bVal !== sId) return false;
        }
        if (statusFilter !== 'all' && plan.status !== statusFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const bName = plan.branchApplicability ? (branchNameById.get(plan.branchApplicability.trim().toLowerCase()) ?? plan.branchApplicability) : '';
          const matches =
            plan.name.toLowerCase().includes(q) ||
            plan.duration.toLowerCase().includes(q) ||
            String(plan.price).includes(q) ||
            plan.features.some((f) => f.toLowerCase().includes(q)) ||
            bName.toLowerCase().includes(q) ||
            (plan.branchApplicability?.toLowerCase().includes(q) ?? false);
          if (!matches) return false;
        }
        return true;
      }),
    [plans, selectedBranch, isAllBranches, statusFilter, searchQuery, branchNameById],
  );

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const editingPlan = editingId === null ? null : plans.find((plan) => plan.id === editingId) ?? null;
  const planToDelete = deleteId === null ? null : plans.find((plan) => plan.id === deleteId) ?? null;

  const closeForm = useCallback(() => setShowForm(false), []);
  const closeDeleteDialog = useCallback(() => setDeleteId(null), []);
  const handleCreate = () => { setEditingId(null); setShowForm(true); };
  const handleEdit = (plan: AdminPlansPlan) => { setEditingId(plan.id); setShowForm(true); };

  const handleValidatePlan = (values: AdminPlansFormValues) => {
    const editing = editingId !== null;
    const planCurrency = editingPlan?.currencyCode ?? 'INR';
    const divisor = getCurrencyMinorDivisor(planCurrency);
    const shiftRatesMinor: Record<string, number> = {};
    if (values.morningRate?.trim() && Number.isFinite(Number(values.morningRate))) shiftRatesMinor.morning = Math.round(Number(values.morningRate) * divisor);
    if (values.afternoonRate?.trim() && Number.isFinite(Number(values.afternoonRate))) shiftRatesMinor.afternoon = Math.round(Number(values.afternoonRate) * divisor);
    if (values.eveningRate?.trim() && Number.isFinite(Number(values.eveningRate))) shiftRatesMinor.evening = Math.round(Number(values.eveningRate) * divisor);
    if (values.nightRate?.trim() && Number.isFinite(Number(values.nightRate))) shiftRatesMinor.night = Math.round(Number(values.nightRate) * divisor);
    if (values.fullDayRate?.trim() && Number.isFinite(Number(values.fullDayRate))) shiftRatesMinor.fullDay = Math.round(Number(values.fullDayRate) * divisor);

    const rawCompare = values.comparePrice?.trim();
    const comparePriceNum = rawCompare && Number.isFinite(Number(rawCompare)) && Number(rawCompare) >= 0 ? Number(rawCompare) : null;
    const priceMinor = Math.round(Number(values.price) * divisor);
    const comparePriceMinor = comparePriceNum !== null ? Math.round(comparePriceNum * divisor) : null;
    if (comparePriceMinor !== null && comparePriceMinor < priceMinor) {
      toast.error(tOr('COMPARE_PRICE_TOO_LOW', 'Regular price must be greater than or equal to offer price.'), { id: 'admin-plans-compare-price-err' });
      return;
    }
    const applicableShiftIds = Array.from(new Set((values.applicableShiftIds ?? []).filter(Boolean)));
    const shiftSelectionMode: 'ALL_SHIFTS' | 'ANY_ONE' | 'ALL_COMBO' | 'ANY_SUBSET' = applicableShiftIds.length === 0
      ? 'ALL_SHIFTS'
      : applicableShiftIds.length === 1
        ? 'ANY_ONE'
        : (values.shiftSelectionMode && values.shiftSelectionMode !== 'ALL_SHIFTS' ? values.shiftSelectionMode : 'ANY_SUBSET');

    const basePayload = {
      name: values.name.trim(),
      priceMinor,
      comparePriceMinor,
      durationLabel: values.duration.trim(),
      durationDays: Number(values.durationDays),
      features: values.features.split('\n').map((feature) => feature.trim()).filter(Boolean),
      branchApplicability: values.branchApplicability || 'All Branches',
      applicableShiftIds,
      shiftSelectionMode,
    };
    const hasShiftRates = Object.keys(shiftRatesMinor).length > 0;
    const callbacks = {
      onSuccess: (saved: AdminPlansPlan) => {
        toast.success(t(editing ? 'PLAN_UPDATED' : 'PLAN_CREATED', { name: saved.name }), { id: 'admin_members-members_plans-components-AdminMembersPlansPage-toast-48-2' });
        setShowForm(false);
        setEditingId(null);
      },
      onError: (err: unknown) => {
        toast.error(resolveAdminMembersPlansErrorMessage(err, (k) => t(k), 'PERSISTENCE_BLOCKED'), { id: 'admin_members-members_plans-components-AdminMembersPlansPage-toast-35-1' });
      },
    };
    if (editing && editingId) {
      updateMutation.mutate({ id: editingId, payload: { ...basePayload, shiftRatesMinor: hasShiftRates ? shiftRatesMinor : null, multiShiftDiscount: values.multiShiftDiscount?.trim() ?? '' } }, callbacks);
    } else {
      createMutation.mutate({ ...basePayload, ...(hasShiftRates ? { shiftRatesMinor } : {}), ...(values.multiShiftDiscount?.trim() ? { multiShiftDiscount: values.multiShiftDiscount.trim() } : {}) }, callbacks);
    }
  };

  const handleToggleStatus = (plan: AdminPlansPlan) => {
    const nextStatus = plan.status === 'Active' ? 'INACTIVE' : 'ACTIVE';
    updateMutation.mutate(
      { id: plan.id, payload: { status: nextStatus } },
      {
        onSuccess: (saved) => {
          toast.success(t('PLAN_UPDATED', { name: saved.name }), {
            id: 'admin_members-members_plans-components-AdminMembersPlansPage-toast-48-2',
          });
        },
        onError: (err) => {
          toast.error(resolveAdminMembersPlansErrorMessage(err, (k) => t(k), 'PERSISTENCE_BLOCKED'), {
            id: 'admin_members-members_plans-components-AdminMembersPlansPage-toast-35-1',
          });
        },
      },
    );
  };

  const handleDelete = () => {
    if (!deleteId) return;
    const targetId = deleteId;
    const targetName = planToDelete?.name ?? '';
    deleteMutation.mutate(targetId, {
      onSuccess: () => {
        toast.success(t('PLAN_DELETED', { name: targetName }), { id: 'admin_members-members_plans-components-AdminMembersPlansPage-toast-55-4' });
        setDeleteId(null);
      },
      onError: (err) => {
        toast.error(resolveAdminMembersPlansErrorMessage(err, (k) => t(k), 'DELETE_BLOCKED'), { id: 'admin_members-members_plans-components-AdminMembersPlansPage-toast-53-3' });
      },
    });
  };

  return (
    <div className="w-full space-y-6 text-text-primary pb-10">

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 md:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">{t('PAGE_TITLE')}</h1>
            <p className="text-xs sm:text-sm text-text-secondary">{t('PAGE_SUBTITLE')}</p>
          </div>
          <button
            type="button"
            data-testid="admin_plans-AdminMembersPlansMain-control-001"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            onClick={handleCreate}
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t('CREATE_PLAN')}</span>
          </button>
        </div>
      </div>

      <AdminMembersPlansKpiGrid plans={plans} kpis={plansKpisQuery.data ?? null} />

      <AdminMembersPlansPricingRuleSettings />

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-card sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="relative min-w-0 w-full sm:min-w-60 sm:max-w-sm sm:flex-1">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
          <input id="adm-members-plans-page-search-query" name="adm-members-plans-page-search-query"
            maxLength={100}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tOr('SEARCH_PLACEHOLDER', 'Search plans by name, feature, duration, or branch...')}
            className="min-h-11 w-full rounded-xl border border-border bg-input py-2 ps-9 pe-3 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface-highlight p-1">
            {(['all', 'Active', 'Inactive'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-xs font-semibold motion-safe:transition-colors ${
                  statusFilter === status ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {status === 'all' ? tOr('FILTER_ALL_PLANS', 'All Plans') : status === 'Active' ? t('STATUS_ACTIVE') : t('STATUS_INACTIVE')}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => exportPlansCsv(visiblePlans, typeof t.has === 'function' && t.has('EXPORT_CSV_SUCCESS') ? t('EXPORT_CSV_SUCCESS', { count: visiblePlans.length }) : undefined)} disabled={visiblePlans.length === 0} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3.5 py-2 text-xs font-medium text-info-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40" title={tOr('EXPORT_CSV_TITLE', 'Export Plans to CSV')}>
              <Download size={14} strokeWidth={2} aria-hidden="true" /><span>CSV</span>
            </button>
            <button type="button" onClick={() => exportPlansExcel(visiblePlans, typeof t.has === 'function' && t.has('EXPORT_EXCEL_SUCCESS') ? t('EXPORT_EXCEL_SUCCESS', { count: visiblePlans.length }) : undefined)} disabled={visiblePlans.length === 0} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-medium text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40" title={tOr('EXPORT_EXCEL_TITLE', 'Export Plans to Excel (.xls)')}>
              <FileSpreadsheet size={14} strokeWidth={2} aria-hidden="true" /><span>Excel</span>
            </button>
            <button type="button" onClick={() => printPlansCatalogHtml(visiblePlans, selectedBranch?.name)} disabled={visiblePlans.length === 0} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-medium text-primary-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40" title={tOr('EXPORT_PRINT_TITLE', 'Print Plans Roster')}>
              <Printer size={14} strokeWidth={2} aria-hidden="true" /><span>{tOr('EXPORT_PRINT', 'Print')}</span>
            </button>
          </div>
        </div>
      </div>

      {plansQuery.isError ? (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-6 text-danger-text">
          {t('LOAD_ERROR')}
          <button type="button" className="ms-3 inline-flex min-h-11 items-center rounded-xl border border-danger px-3.5 py-2 text-xs font-semibold text-danger-text hover:opacity-90" onClick={() => { void plansQuery.refetch(); }}>
            {t('RETRY')}
          </button>
        </div>
      ) : null}
      {plansQuery.isPending ? <div role="status" className="rounded-2xl border border-border bg-card p-8 text-center text-text-secondary">{t('LOADING')}</div> : null}
      {!plansQuery.isPending && !plansQuery.isError && visiblePlans.length === 0 ? <div role="status" className="rounded-2xl border border-border bg-card p-8 text-center text-text-secondary">{t('EMPTY')}</div> : null}
      {!plansQuery.isPending && !plansQuery.isError && visiblePlans.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visiblePlans.map((plan) => (
            <AdminMembersPlansPlanCard
              key={plan.id}
              plan={plan}
              locale={locale}
              branchDisplayName={plan.branchApplicability ? (branchNameById.get(plan.branchApplicability.trim().toLowerCase()) ?? plan.branchApplicability) : undefined}
              onEdit={handleEdit}
              onDelete={setDeleteId}
              onToggleStatus={handleToggleStatus}
              isTogglingStatus={updateMutation.isPending}
            />
          ))}
        </div>
      ) : null}

      <AdminPlansFormDialog open={showForm} editingPlan={editingPlan} onClose={closeForm} onValidated={handleValidatePlan} />
      <AdminPlansDeleteDialog open={deleteId !== null} planName={planToDelete?.name ?? ''} onClose={closeDeleteDialog} onConfirm={handleDelete} />
    </div>
  );
}

/** Standardized empty state component for lists/tables in the admin_plans module. */
export function AdminPlansEmptyState({ title, description }: AdminPlansEmptyStateProps) {
  const t = useTranslations('ADMIN_PLANS');
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center text-text-secondary border border-dashed border-border rounded-lg">
      <p className="font-medium text-text-primary">{title ?? t('EMPTY_STATE_TITLE')}</p>
      <p className="text-sm mt-1">{description ?? t('EMPTY_STATE_DESCRIPTION')}</p>
    </div>
  );
}
