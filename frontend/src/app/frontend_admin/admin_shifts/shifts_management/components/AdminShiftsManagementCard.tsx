'use client';

import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { formatAdminShiftsManagementCurrency } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementCurrency';
import { formatShiftTime12h } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementTime';
import { Building2, Clock, Edit3, Moon, Power, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

function parseMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  return Number(parts[0] ?? 0) * 60 + Number(parts[1] ?? 0);
}

function getShiftDurationHours(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 0;
  let diff = parseMinutes(endTime) - parseMinutes(startTime);
  if (diff <= 0) diff += 1440;
  return Math.round((diff / 60) * 10) / 10;
}

function isShiftOvernight(startTime: string, endTime: string): boolean {
  if (!startTime || !endTime) return false;
  return parseMinutes(endTime) < parseMinutes(startTime);
}

function getBranchBadgeClass(): string {
  return 'border-info bg-info-bg text-info-text';
}

interface AdminShiftsManagementCardProps {
  shift: AdminShiftsShift;
  onEdit: (shift: AdminShiftsShift) => void;
  onToggleActive: (shiftId: string) => void;
  onDelete: (shiftId: string) => void;
}

export function AdminShiftsManagementCard({
  shift, onEdit, onToggleActive, onDelete,
}: AdminShiftsManagementCardProps) {
  const t = useTranslations('ADMIN_SHIFTS');
  const locale = useLocale();
  const duration = getShiftDurationHours(shift.startTime, shift.endTime);
  const overnight = isShiftOvernight(shift.startTime, shift.endTime);
  const branchBadgeClass = getBranchBadgeClass();
  const hasCustomCap = shift.capacity > 0;
  const isOverbooked = hasCustomCap && shift.occupancy > shift.capacity;
  const occupancyPct = hasCustomCap ? Math.min(100, Math.max(0, Math.round((shift.occupancy / shift.capacity) * 100))) : 0;

  return (
    <div className={`min-w-0 rounded-xl border border-border bg-card p-4 motion-safe:transition-colors hover:border-border-focus${!shift.active ? ' opacity-75' : ''}`}>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="text-base font-bold text-text-primary">{shift.name}</h2>
            <div className="flex items-center gap-1.5 mt-1">
              {shift.branchName && (
                <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${branchBadgeClass}`}>
                  <Building2 size={11} className="shrink-0" aria-hidden="true" />
                  <span>{shift.branchName}</span>
                </span>
              )}
              {overnight && (
                <span className="inline-flex items-center gap-0.5 rounded-md border border-purple-text bg-purple-bg px-1.5 py-0.5 text-xs font-semibold text-purple-text">
                  <Moon size={10} aria-hidden="true" /> {t('overnightBadge')}
                </span>
              )}
            </div>
          </div>
          <span
            data-testid="admin_shifts-page-state-008"
            className={`inline-flex min-h-6 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              shift.active ? 'border-success-text bg-success-bg text-success-text' : 'border-border bg-surface-highlight text-text-secondary'
            }`}
          >
            {shift.active ? t('activeStatus') : t('inactiveStatus')}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-highlight p-3">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-text-primary flex items-center gap-1.5">
              <Clock size={13} className="text-primary-text" aria-hidden="true" />
              <span>{formatShiftTime12h(shift.startTime)} → {formatShiftTime12h(shift.endTime)}</span>
            </p>
            <p className="text-xs text-text-secondary font-mono mt-0.5">{t('hoursDurationLabel', { hours: duration })}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-bold text-primary-text shadow-card">
            <span>{t('monthlyRatePerMo', { amount: formatAdminShiftsManagementCurrency(shift.monthlyPrice ?? 0, locale, shift.currency) })}</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div>
            <p className="text-xs text-text-secondary">{t('occupancy')}</p>
            <p className="text-sm font-semibold tabular-nums text-text-primary">
              {t('studentsCount', { count: shift.occupancy })}
              {hasCustomCap && (
                <span className="font-mono text-xs text-text-secondary"> {t('desksSlashUnit', { capacity: shift.capacity })}</span>
              )}
            </p>
          </div>
          {hasCustomCap ? (
            <div className="w-24 h-2 overflow-hidden rounded-full bg-surface-highlight" role="progressbar" aria-valuenow={occupancyPct} aria-valuemin={0} aria-valuemax={100}>
              <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" className="h-full w-full block">
                <rect x={0} y={0} width={occupancyPct} height={8} rx={4} className={isOverbooked ? 'fill-danger' : 'fill-primary'} />
              </svg>
            </div>
          ) : (
            <span className="rounded-md border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary">
              {t('customCapacityAutoBadge')}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button" onClick={() => onEdit(shift)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-focus bg-primary-subtle px-3 py-2 text-xs font-semibold text-primary-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer"
              title={t('editShiftBtnTitle')}
            >
              <Edit3 size={14} aria-hidden="true" /><span>{t('editBtn')}</span>
            </button>
            <button
              type="button" onClick={() => onToggleActive(shift.id)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold motion-safe:transition-opacity hover:opacity-90 cursor-pointer ${
                shift.active ? 'border-warning bg-warning-bg text-warning-text' : 'border-success bg-success-bg text-success-text'
              }`}
              title={shift.active ? t('deactivateShiftTitleAttr') : t('activateShiftTitleAttr')}
            >
              <Power size={14} aria-hidden="true" /><span>{shift.active ? t('deactivateBtn') : t('activateBtn')}</span>
            </button>
          </div>
          <button
            type="button" onClick={() => onDelete(shift.id)}
            aria-label={t('deleteShiftAria', { name: shift.name })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer"
            title={t('deleteShiftAria', { name: shift.name })}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
