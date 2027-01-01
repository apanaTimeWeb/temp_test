'use client';

import { AdminShiftsGapKpiGrid } from '@/app/frontend_admin/admin_shifts/shifts_gap/components/AdminShiftsGapKpiGrid';
import { ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_shifts/shifts_gap/constants/admin_shifts_gap.constants';
import AdminShiftsGapOverstayAuditTable from '@/app/frontend_admin/admin_shifts/shifts_gap/components/AdminShiftsGapOverstayAuditTable';
import { useAdminShiftsGapData } from '@/app/frontend_admin/admin_shifts/shifts_gap/hooks/useAdminShiftsGapData';
import { formatAdminShiftsGapCurrency } from '@/app/frontend_admin/admin_shifts/shifts_gap/utils/formatAdminShiftsGapCurrency';
import { resolveAdminShiftsGapErrorMessage } from '@/app/frontend_admin/admin_shifts/shifts_gap/utils/resolveAdminShiftsGapErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { formatTime12h } from '@/lib/format_time_12h';
import { AlertCircle, CheckCircle2, Clock, Filter, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

function fmtH(h: number) {
  const wholeH = Math.floor(h) % 24;
  const mins = Math.round((h - Math.floor(h)) * 60);
  const suffix = wholeH >= 12 ? 'PM' : 'AM';
  const display = wholeH > 12 ? wholeH - 12 : wholeH === 0 ? 12 : wholeH;
  return `${display}:${String(mins).padStart(2, '0')} ${suffix}`;
}

function formatShiftHeading(name: string, t: (k: string, v?: Record<string, string>) => string): string { return /\bshift\b/i.test(name) ? name : t('shiftNameWithShift', { name }); }

export function AdminShiftsShiftGapPage() {
  const t = useTranslations('ADMIN_SHIFTS_GAP');
  const locale = useLocale();
  const { selectedBranchId } = useAdminBranch();
  const { gaps: sourceGaps, auditRecords, isLoading, isError, error, refetch } = useAdminShiftsGapData(selectedBranchId);
  const [shiftFilter, setShiftFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('shiftFilter', 'All');

  const uniqueShiftOptions = useMemo(
    () => sourceGaps.map((shift) => ({
      id: shift.id || shift.name,
      label: shift.branchName ? `${formatShiftHeading(shift.name, t)} — ${shift.branchName}` : formatShiftHeading(shift.name, t),
    })),
    [sourceGaps, t],
  );

  const visible = useMemo(() => {
    if (shiftFilter === 'All') return sourceGaps;
    const byId = sourceGaps.filter((shift) => shift.id === shiftFilter);
    if (byId.length > 0) return byId;
    return sourceGaps.filter((shift) => shift.name === shiftFilter);
  }, [shiftFilter, sourceGaps]);

  const visibleAuditRecords = useMemo(() => {
    if (shiftFilter === 'All') return auditRecords;
    const byId = auditRecords.filter((rec) => rec.id === shiftFilter);
    if (byId.length > 0) return byId;
    return auditRecords.filter((rec) => rec.shiftName === shiftFilter);
  }, [auditRecords, shiftFilter]);

  const gapStats = useMemo(() => {
    const totalShifts = visible.length;
    const totalGapSeats = visible.reduce((acc, s) => acc + Math.max(0, s.capacity - s.occupied), 0);
    const estRevLoss = visible.reduce((acc, s) => acc + s.gaps.reduce((gAcc, g) => gAcc + g.revLoss, 0), 0);
    const totalCapacity = visible.reduce((acc, s) => acc + s.capacity, 0);
    const avgGapPct = totalCapacity > 0 ? Math.max(0, Math.min(100, Math.round((totalGapSeats / totalCapacity) * 100))) : 0;
    const currencies = new Set(visible.map((s) => s.currency).filter(Boolean));
    const currency = currencies.size === 1 ? (Array.from(currencies)[0] as string) : (currencies.size === 0 ? ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY : 'MULTI');
    return { totalShifts, totalGapSeats, estRevLoss: currencies.size > 1 ? 0 : estRevLoss, avgGapPct, currency };
  }, [visible]);

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
              {t('gapHeroBadge')}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2.5 mt-1">
            <TrendingUp size={24} className="text-primary-text" aria-hidden="true" />
            {t('shiftGapTitle')}
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            {t('gapHeroSubtitle')}
          </p>
        </div>
      </div>

      <AdminShiftsGapKpiGrid
        totalShifts={gapStats.totalShifts}
        avgGapPct={gapStats.avgGapPct}
        totalGapSeats={gapStats.totalGapSeats}
        estRevLoss={gapStats.estRevLoss}
        currency={gapStats.currency}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-input px-3 py-2">
            <Filter size={13} className="text-info-text shrink-0" aria-hidden="true" />
            <select
              id="admin-shifts-gap-shift-filter"
              name="shiftFilter"
              aria-label={t('shift')}
              data-testid="admin_shifts-page-control-001"
              className="min-h-8 bg-transparent text-xs text-text-primary focus:outline-none cursor-pointer font-medium"
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
            >
              <option value="All" className="bg-card text-text-primary">{t('allShiftsOverview')}</option>
              {uniqueShiftOptions.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-card text-text-primary">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-text-secondary font-medium">
          {t('gapLiveHint')}
        </p>
      </div>

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>
            {resolveAdminShiftsGapErrorMessage(error, {
              network: t('gapErrorNetwork'),
              timeout: t('gapErrorTimeout'),
              generic: t('gapLoadError'),
            })}
          </span>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer">
            {t('retry')}
          </button>
        </div>
      )}

      {isLoading && visible.length === 0 && (
        <div role="status" className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-text-secondary">
          {t('loadingGapAnalytics')}
        </div>
      )}

      {!isLoading && !isError && visible.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-text-secondary space-y-2">
          <p>{t('noShiftsDefined')}</p>
          {shiftFilter !== 'All' && (
            <button type="button" onClick={() => setShiftFilter('All')} className="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-semibold text-primary-text hover:bg-surface-hover cursor-pointer">{t('allShiftsOverview')}</button>
          )}
        </div>
      )}

      <div className="space-y-4">
        {visible.map((shift) => {
          const utilPct = shift.capacity > 0 ? Math.min(100, Math.max(0, Math.round((shift.occupied / shift.capacity) * 100))) : 0;
          const gapPct = shift.capacity > 0 ? Math.max(0, 100 - utilPct) : 0;
          const idleSeats = Math.max(0, shift.capacity - shift.occupied);
          const firstBooked = shift.booked[0];
          const lastBooked = shift.booked[shift.booked.length - 1];
          const timeRangeLabel =
            shift.startTime && shift.endTime
              ? `${formatTime12h(shift.startTime)} – ${formatTime12h(shift.endTime)}`
              : firstBooked && lastBooked
                ? `${fmtH(firstBooked.startH)} – ${fmtH(lastBooked.endH)}`
                : t('standardHours');

          return (
            <div
              key={shift.id}
              className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4"
            >
              <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-text-primary">{formatShiftHeading(shift.name, t)}</h2>
                    {shift.branchName && (
                      <span className="inline-flex items-center rounded-md border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary">
                        {shift.branchName}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-md border border-info bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-text">
                      <Clock size={11} aria-hidden="true" />
                      {timeRangeLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">
                    {t('totalCapacityLabel')} <strong className="text-text-primary font-mono">{t('desksCount', { count: shift.capacity })}</strong> · {t('occupiedLabel')}{' '}
                    <strong className="text-success-text font-mono">{shift.occupied}</strong> · {t('idleGapLabel')}{' '}
                    <strong className="text-danger-text font-mono">{t('idleDesksCount', { count: idleSeats })}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-end">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary block">
                      {t('occupancyVsGap')}
                    </span>
                    <span className="text-base font-extrabold text-success-text font-mono">
                      {utilPct}% <span className="text-xs text-text-secondary font-normal">{t('occupiedPctSuffix')}</span>
                    </span>
                  </div>
                  <div className="text-end ps-3 border-s border-border">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary block">
                      {t('gapLeakage')}
                    </span>
                    <span className="text-base font-extrabold text-danger-text font-mono">
                      {gapPct}% <span className="text-xs text-text-secondary font-normal">{t('idlePctSuffix')}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-text-secondary font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-success-text" />
                    <strong>{t('bookedDesksLabel')}</strong> {shift.occupied} ({utilPct}%)
                  </span>
                  <span className="flex items-center gap-1.5 text-danger-text">
                    <span className="h-2 w-2 rounded-full bg-danger-text" />
                    <strong>{t('idleCapacityGapLabel')}</strong> {idleSeats} ({gapPct}%)
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-xl overflow-hidden bg-surface-highlight border border-border" role="img" aria-label={`${t('occupiedLabel')} ${shift.occupied} (${utilPct}%), ${t('idleGapLabel')} ${idleSeats} (${gapPct}%)`}>
                  <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" className="h-full w-full block">
                    <rect x={0} y={0} width={utilPct} height={10} className="fill-success" />
                    <rect x={utilPct} y={0} width={gapPct} height={10} className="fill-warning" />
                  </svg>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="min-w-0 rounded-xl border border-border bg-surface-highlight p-3 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary-text flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-success-text" aria-hidden="true" />
                    {t('activeStudentBatches')}
                  </span>
                  <div className="space-y-1.5">
                    {shift.booked.length === 0 ? (
                      <p className="text-xs text-text-secondary italic py-1">{t('noStudentsFound')}</p>
                    ) : (
                      shift.booked.map((b) => (
                        <div
                          key={`${b.startH}-${b.endH}`}
                          className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-border-focus bg-primary-subtle px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-semibold text-text-primary">{t('occupiedBatchCount', { count: Number(b.label) || shift.occupied })}</span>
                          <span className="font-mono text-xs text-primary-text">
                            {shift.startTime && shift.endTime ? `${formatTime12h(shift.startTime)} – ${formatTime12h(shift.endTime)}` : `${fmtH(b.startH)} – ${fmtH(b.endH)}`}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="min-w-0 rounded-xl border border-border bg-surface-highlight p-3 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-warning-text flex items-center gap-1.5">
                    <AlertCircle size={13} className="text-warning-text" aria-hidden="true" />
                    {t('detectedGapWindows')}
                  </span>
                  <div className="space-y-1.5">
                    {shift.gaps.length === 0 ? (
                      <p className="text-xs text-text-secondary italic py-1">{t('noGapWindowsDetected')}</p>
                    ) : (
                      shift.gaps.map((g) => (
                        <div
                          key={`${g.startH}-${g.endH}`}
                          className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-warning bg-warning-bg px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              data-testid="admin_shifts-page-state-003"
                              className="rounded-md border border-warning bg-card px-1.5 py-0.5 text-xs font-bold text-warning-text"
                            >
                              {t('gapWindowBadge')}
                            </span>
                            <span className="font-semibold text-text-primary">
                              {shift.startTime && shift.endTime ? `${formatTime12h(shift.startTime)} – ${formatTime12h(shift.endTime)}` : `${fmtH(g.startH)} – ${fmtH(g.endH)}`} ({t('seatsEmptyLabel', { count: g.seats })})
                            </span>
                          </div>
                          <span className="font-mono font-bold text-danger-text">
                            {t('negativeRatePerDay', { amount: formatAdminShiftsGapCurrency(g.revLoss, locale, shift.currency) })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <AdminShiftsGapOverstayAuditTable records={visibleAuditRecords} />
    </div>
  );
}

export default AdminShiftsShiftGapPage;
