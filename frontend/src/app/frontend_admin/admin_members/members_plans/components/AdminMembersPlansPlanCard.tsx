'use client';

import { ADMIN_PLANS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import type { AdminPlansPlan } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { formatAdminPlansPrice } from '@/app/frontend_admin/admin_members/members_plans/utils/adminMembersPlansSpreadsheet';
import { Building2, CheckCircle, Clock, Pencil, Power, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminMembersPlansPlanCardProps {
  plan: AdminPlansPlan;
  locale: string;
  branchDisplayName?: string;
  onEdit: (plan: AdminPlansPlan) => void;
  onDelete: (planId: string) => void;
  onToggleStatus?: (plan: AdminPlansPlan) => void;
  isTogglingStatus?: boolean;
}

export function AdminMembersPlansPlanCard({
  plan,
  locale,
  branchDisplayName,
  onEdit,
  onDelete,
  onToggleStatus,
  isTogglingStatus = false,
}: AdminMembersPlansPlanCardProps) {
  const t = useTranslations('ADMIN_PLANS');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const localizedStatus =
    plan.status === ADMIN_PLANS_STATUS_VALUES[0]
      ? t('STATUS_ACTIVE')
      : plan.status === ADMIN_PLANS_STATUS_VALUES[1]
        ? t('STATUS_INACTIVE')
        : t('STATUS_UNKNOWN');
  const isActive = plan.status === ADMIN_PLANS_STATUS_VALUES[0];
  const allBranchesText = tOr('ALL_BRANCHES', 'All Branches');
  const branchLabel = !plan.branchApplicability || plan.branchApplicability === 'ALL' || plan.branchApplicability === 'All Branches'
    ? allBranchesText
    : (branchDisplayName ?? plan.branchApplicability);
  const branchBadgeClass =
    branchLabel === allBranchesText
      ? 'border-info bg-info-bg text-info-text'
      : 'border-border-focus bg-primary-subtle text-primary-text';

  return (
    <div
      className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1 hover:border-border-focus"
      data-admin-inactive={plan.status === ADMIN_PLANS_STATUS_VALUES[1] ? 'true' : 'false'}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-text-primary tracking-tight leading-snug">{plan.name}</h3>
          <span
            data-testid={`admin_plans-AdminMembersPlansMain-plan-status-${plan.id}`}
            aria-label={`${plan.name} ${t('STATUS_SUFFIX')}: ${localizedStatus}`}
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
              isActive ? 'border-success bg-success-bg text-success-text' : 'border-danger bg-danger-bg text-danger-text'
            }`}
          >
            {localizedStatus}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-extrabold text-text-primary" aria-label={t('PRICE')}>
            {formatAdminPlansPrice(plan.price, plan.currencyCode, plan.amountUnit, locale)}
          </span>
          {plan.comparePrice && plan.comparePrice > plan.price ? (
            <>
              <span className="text-xs font-medium text-text-secondary line-through">
                {formatAdminPlansPrice(plan.comparePrice, plan.currencyCode, plan.amountUnit, locale)}
              </span>
              <span className="rounded-full border border-success bg-success-bg px-2 py-0.5 text-xs font-bold text-success-text">
                {t('SAVE_AMOUNT', { amount: formatAdminPlansPrice(plan.comparePrice - plan.price, plan.currencyCode, plan.amountUnit, locale) })}
              </span>
            </>
          ) : null}
          <span className="text-xs text-text-secondary">/ {t('DURATION_DAYS', { count: plan.durationDays })}</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span
            data-testid="admin_plans-AdminMembersPlansMain-state-004"
            className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-medium text-primary-text"
          >
            👥 {plan.subscribers} {t('ACTIVE_SUBSCRIBERS')}
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${branchBadgeClass}`}>
            <Building2 size={11} className="shrink-0" aria-hidden="true" />
            <span>{branchLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-highlight px-2.5 py-0.5 text-xs font-medium text-text-secondary">
            <Clock size={11} className="shrink-0 text-primary-text" aria-hidden="true" />
            <span>
              {!plan.applicableShiftIds || plan.applicableShiftIds.length === 0
                ? t('SHIFT_BINDING_ALL_BADGE')
                : plan.shiftSelectionMode === 'ALL_COMBO'
                  ? t('SHIFT_CARD_COMBO', { count: plan.applicableShiftIds.length })
                  : plan.shiftSelectionMode === 'ANY_ONE'
                    ? t('SHIFT_CARD_ANY_ONE', { count: plan.applicableShiftIds.length })
                    : t('SHIFT_CARD_ANY_SUBSET', { count: plan.applicableShiftIds.length })}
            </span>
          </span>
        </div>

        <div className="mt-4 border-t border-border pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('FEATURES')}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {plan.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-xs text-text-primary">
                <CheckCircle size={14} className="mt-0.5 shrink-0 text-success-text" strokeWidth={2} aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5 flex justify-end gap-1.5 border-t border-border pt-3">
        {onToggleStatus && (
          <button
            type="button"
            disabled={isTogglingStatus}
            aria-label={`${isActive ? tOr('PLAN_DEACTIVATE', 'Deactivate') : tOr('PLAN_ACTIVATE', 'Activate')} ${plan.name}`}
            title={isActive ? tOr('PLAN_DEACTIVATE_TITLE', 'Deactivate plan') : tOr('PLAN_ACTIVATE_TITLE', 'Activate plan')}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface-highlight text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onToggleStatus(plan)}
          >
            <Power size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          data-testid={`admin_plans-AdminMembersPlansMain-edit-${plan.id}`}
          aria-label={`${t('EDIT')} ${plan.name}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface-highlight text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onEdit(plan)}
          title={t('EDIT')}
        >
          <Pencil size={15} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid={`admin_plans-AdminMembersPlansMain-delete-${plan.id}`}
          aria-label={`${t('DELETE')} ${plan.name}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface-highlight text-danger-text hover:bg-danger-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onDelete(plan.id)}
          title={t('DELETE')}
        >
          <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
