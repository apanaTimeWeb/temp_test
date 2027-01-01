'use client';

// RESPONSIBILITY: Owner-local checkbox + mode selector binding an Admin membership plan to live branch shifts.
// FLOW: AdminMembersPlansFormDialog -> AdminMembersPlansShiftBindingSection -> useAdminPlanShiftOptions -> /api/v1/admin/members/plans/shifts

import { useAdminPlanShiftOptions } from '@/app/frontend_admin/admin_members/members_plans/hooks/useAdminMembersPlansMain';
import type { AdminPlanShiftSelectionMode } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { formatAdminMembersPlansInr } from '@/app/frontend_admin/admin_members/members_plans/utils/formatAdminMembersPlansInr';
import { formatTime12h } from '@/lib/format_time_12h';
import { Clock, Layers, Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface AdminMembersPlansShiftBindingSectionProps {
  selectedBranchId?: string | null;
  selectedShiftIds: string[];
  shiftSelectionMode: AdminPlanShiftSelectionMode;
  onChangeShiftIds: (ids: string[]) => void;
  onChangeMode: (mode: AdminPlanShiftSelectionMode) => void;
  planPriceMajor: string;
  comparePriceMajor: string;
  durationDays: string;
}

export function AdminMembersPlansShiftBindingSection({
  selectedBranchId,
  selectedShiftIds,
  shiftSelectionMode,
  onChangeShiftIds,
  onChangeMode,
  planPriceMajor,
  comparePriceMajor,
  durationDays,
}: AdminMembersPlansShiftBindingSectionProps) {
  const t = useTranslations('ADMIN_PLANS');
  const locale = useLocale();
  const shiftsQuery = useAdminPlanShiftOptions(selectedBranchId, true);
  const shifts = shiftsQuery.data ?? [];
  const isSpecific = selectedShiftIds.length > 0;
  const priceNum = Number(planPriceMajor) || 0;
  const compareNum = Number(comparePriceMajor) || 0;
  const savings = compareNum > priceNum ? compareNum - priceNum : 0;

  const toggleShift = (shiftId: string) => {
    const exists = selectedShiftIds.includes(shiftId);
    const next = exists ? selectedShiftIds.filter((id) => id !== shiftId) : [...selectedShiftIds, shiftId];
    onChangeShiftIds(next);
    if (next.length === 0) onChangeMode('ALL_SHIFTS');
    else if (next.length === 1) onChangeMode('ANY_ONE');
    else if (shiftSelectionMode === 'ALL_SHIFTS') onChangeMode('ANY_SUBSET');
  };

  const selectedNames = shifts
    .filter((s) => selectedShiftIds.includes(s.id))
    .map((s) => s.name);

  const modeOptions: Array<{ value: Exclude<AdminPlanShiftSelectionMode, 'ALL_SHIFTS'>; title: string; desc: string }> = [
    { value: 'ANY_ONE', title: t('SHIFT_MODE_ANY_ONE'), desc: t('SHIFT_MODE_ANY_ONE_DESC') },
    { value: 'ALL_COMBO', title: t('SHIFT_MODE_ALL_COMBO'), desc: t('SHIFT_MODE_ALL_COMBO_DESC') },
    { value: 'ANY_SUBSET', title: t('SHIFT_MODE_ANY_SUBSET'), desc: t('SHIFT_MODE_ANY_SUBSET_DESC') },
  ];

  const previewSummary = !isSpecific
    ? t('SHIFT_PREVIEW_ALL')
    : shiftSelectionMode === 'ALL_COMBO'
      ? t('SHIFT_PREVIEW_COMBO', { shifts: selectedNames.join(' + ') })
      : shiftSelectionMode === 'ANY_ONE'
        ? t('SHIFT_PREVIEW_ANY_ONE', { shifts: selectedNames.join(' / ') })
        : t('SHIFT_PREVIEW_ANY_SUBSET', { shifts: selectedNames.join(', ') });

  return (
    <div className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3" data-testid="admin_plans-shift-binding-section">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
          <Clock size={14} className="text-primary-text" aria-hidden="true" />
          {t('SHIFT_BINDING_TITLE')}
        </span>
        <span className="text-xs text-text-secondary">
          {isSpecific ? t('SHIFT_BINDING_SELECTED_COUNT', { count: selectedShiftIds.length }) : t('SHIFT_BINDING_ALL_BADGE')}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => { onChangeShiftIds([]); onChangeMode('ALL_SHIFTS'); }}
          aria-pressed={!isSpecific}
          className={`min-h-11 rounded-xl border px-3 py-2 text-start text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
            !isSpecific ? 'border-border-focus bg-primary-subtle text-primary-text' : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
          }`}
        >
          {t('SHIFT_BINDING_SCOPE_ALL')}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!isSpecific && shifts[0]) {
              onChangeShiftIds([shifts[0].id]);
              onChangeMode('ANY_ONE');
            }
          }}
          aria-pressed={isSpecific}
          disabled={shifts.length === 0}
          className={`min-h-11 rounded-xl border px-3 py-2 text-start text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isSpecific ? 'border-border-focus bg-primary-subtle text-primary-text' : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
          }`}
        >
          {t('SHIFT_BINDING_SCOPE_SPECIFIC')}
        </button>
      </div>

      {shiftsQuery.isPending ? (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-xs text-text-secondary">
          <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
          <span>{t('SHIFT_BINDING_LOADING')}</span>
        </div>
      ) : shiftsQuery.isError ? (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
          <span>{t('SHIFT_BINDING_LOAD_ERROR')}</span>
          <button type="button" onClick={() => void shiftsQuery.refetch()} className="min-h-11 rounded-md border border-danger bg-card px-3 text-xs font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {t('RETRY')}
          </button>
        </div>
      ) : shifts.length === 0 ? (
        <p className="rounded-lg border border-border bg-card px-3 py-2.5 text-xs text-text-secondary">
          {t('SHIFT_BINDING_EMPTY')}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {shifts.map((shift) => {
            const checked = selectedShiftIds.includes(shift.id);
            const monthlyMajor = Number(shift.monthlyPriceMinor || 0) / 100;
            const hours = shift.startTime && shift.endTime ? `${formatTime12h(shift.startTime)} – ${formatTime12h(shift.endTime)}` : '';
            return (
              <label
                key={shift.id}
                className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border p-3 motion-safe:transition-colors ${
                  checked ? 'border-border-focus bg-primary-subtle' : 'border-border bg-card hover:bg-surface-hover'
                }`}
              >
                <input
                  id={`admin-plans-shift-${shift.id}`}
                  name={`planShift_${shift.id}`}
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleShift(shift.id)}
                  data-testid={`admin_plans-shift-checkbox-${shift.id}`}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold truncate ${checked ? 'text-primary-text' : 'text-text-primary'}`}>{shift.name}</span>
                    {monthlyMajor > 0 && (
                      <span className="shrink-0 font-mono text-xs font-semibold text-text-secondary">
                        {formatAdminMembersPlansInr(monthlyMajor, locale)}/mo
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
                    {hours && <span>{hours}</span>}
                    {shift.branchName && !selectedBranchId && (
                      <span className="rounded bg-surface-highlight px-1.5 py-0.5">{shift.branchName}</span>
                    )}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      {selectedShiftIds.length >= 2 && (
        <fieldset className="space-y-2 border-t border-border pt-3">
          <legend className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
            <Layers size={13} className="text-primary-text" aria-hidden="true" />
            {t('SHIFT_MODE_TITLE')}
          </legend>
          <div className="grid grid-cols-1 gap-2">
            {modeOptions.map((opt) => {
              const active = shiftSelectionMode === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 motion-safe:transition-colors ${
                    active ? 'border-border-focus bg-primary-subtle' : 'border-border bg-card hover:bg-surface-hover'
                  }`}
                >
                  <input
                    type="radio"
                    name="admin-plan-shift-mode"
                    value={opt.value}
                    checked={active}
                    onChange={() => onChangeMode(opt.value)}
                    data-testid={`admin_plans-shift-mode-${opt.value}`}
                    className="mt-0.5 h-4 w-4 shrink-0 border-border text-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                  <span className="min-w-0">
                    <span className={`block text-xs font-bold ${active ? 'text-primary-text' : 'text-text-primary'}`}>{opt.title}</span>
                    <span className="block text-xs text-text-secondary">{opt.desc}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-text-secondary">
        <strong className="text-text-primary">{t('SHIFT_PREVIEW_PREFIX')}: </strong>
        <span>{previewSummary}</span>
        {priceNum > 0 && (
          <span className="ms-1 font-semibold text-primary-text">
            {`(${formatAdminMembersPlansInr(priceNum, locale)} / ${durationDays || '30'}d${savings > 0 ? ` · ${t('SAVE_AMOUNT', { amount: formatAdminMembersPlansInr(savings, locale) })}` : ''})`}
          </span>
        )}
      </div>
    </div>
  );
}
