// components/SuperadminDataOverviewRpoRtoGauges.tsx
// RESPONSIBILITY: Renders honest SLA metrics for RPO and archive verification drill (RTO) with full EN/HI i18n.
'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Play, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminDataOverviewRpoRtoStatus } from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import { formatTimestamp } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/superadmin_data_overview_formatters';
import { displayValue } from '@/lib/display_value';

interface SuperadminDataOverviewRpoRtoGaugesProps {
  rpoRto: SuperadminDataOverviewRpoRtoStatus | undefined;
  onSimulateDrill: () => void;
  isSimulatingDrill: boolean;
}

export function SuperadminDataOverviewRpoRtoGauges({
  rpoRto,
  onSimulateDrill,
  isSimulatingDrill,
}: SuperadminDataOverviewRpoRtoGaugesProps) {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  if (!rpoRto) return null;

  const hasBackup = rpoRto.rpoStatus !== 'NO_BACKUP' && rpoRto.currentRpoMinutes !== null;
  const rpoBadgeClass = rpoRto.rpoStatus === 'COMPLIANT'
    ? 'bg-success-bg text-success-text'
    : rpoRto.rpoStatus === 'NO_BACKUP' ? 'bg-warning-bg text-warning-text' : 'bg-danger-bg text-danger-text';
  const rpoDelta = hasBackup ? rpoRto.targetRpoMinutes - (rpoRto.currentRpoMinutes as number) : 0;

  const hasTestedRto = rpoRto.rtoStatus !== 'NOT_TESTED' && rpoRto.testedRtoMinutes !== null;
  const rtoBadgeClass = rpoRto.rtoStatus === 'COMPLIANT'
    ? 'bg-success-bg text-success-text'
    : rpoRto.rtoStatus === 'NOT_TESTED' ? 'bg-warning-bg text-warning-text' : 'bg-danger-bg text-danger-text';
  const canRunDrill = (rpoRto.completedBackupsCount ?? (hasBackup ? 1 : 0)) > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="data_overview-rpo-rto-gauges">
      {/* ── RPO ── */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-card flex flex-col justify-between space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-purple-bg text-purple-text">
              <Clock size={18} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-text-primary">{t('RPO_TITLE')}</h3>
              <p className="text-xs text-text-secondary">{t('RPO_SUBTITLE')}</p>
            </div>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 ${rpoBadgeClass}`}>
            {rpoRto.rpoStatus === 'COMPLIANT' ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
            {rpoRto.rpoStatus}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 py-2 border-y border-border">
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">{t('RPO_TARGET_LABEL')}</div>
            <div className="text-xl font-black text-text-primary mt-0.5 tabular-nums">
              ≤ {t('RPO_VALUE_MINS', { mins: displayValue(rpoRto.targetRpoMinutes) })}
            </div>
            <div className="text-xs text-text-secondary">{t('RPO_TARGET_SUB')}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">{t('RPO_ACTUAL_LABEL')}</div>
            <div className={`text-xl font-black mt-0.5 tabular-nums ${rpoRto.rpoStatus === 'COMPLIANT' ? 'text-success-text' : rpoRto.rpoStatus === 'NO_BACKUP' ? 'text-warning-text' : 'text-danger-text'}`}>
              {hasBackup ? t('RPO_VALUE_MINS', { mins: displayValue(rpoRto.currentRpoMinutes) }) : '—'}
            </div>
            <div className={`text-xs font-medium ${rpoRto.rpoStatus === 'COMPLIANT' ? 'text-success-text' : rpoRto.rpoStatus === 'NO_BACKUP' ? 'text-warning-text' : 'text-danger-text'}`}>
              {!hasBackup ? t('RPO_NOT_RECORDED') : rpoDelta >= 0 ? t('RPO_MARGIN_SAFE', { mins: rpoDelta }) : t('RPO_OVER_TARGET', { mins: Math.abs(rpoDelta) })}
            </div>
          </div>
        </div>

        <div className="text-xs text-text-secondary bg-surface p-3 rounded-lg border border-border">
          <span className="text-text-primary font-semibold">{t('RPO_NOTE_TITLE')}</span>
          {!hasBackup ? t('RPO_NO_BACKUP_HINT') : t('RPO_NOTE_BODY')}
        </div>
      </div>

      {/* ── RTO / Archive Verification Drill ── */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-card flex flex-col justify-between space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-success-bg text-success-text">
              <RotateCcw size={18} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-text-primary">{t('RTO_TITLE')}</h3>
              <p className="text-xs text-text-secondary">{t('RTO_SUBTITLE')}</p>
            </div>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 ${rtoBadgeClass}`}>
            {rpoRto.rtoStatus === 'COMPLIANT' ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
            {rpoRto.rtoStatus}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 py-2 border-y border-border">
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">{t('RTO_TARGET_LABEL')}</div>
            <div className="text-xl font-black text-text-primary mt-0.5 tabular-nums">
              ≤ {t('RPO_VALUE_MINS', { mins: displayValue(rpoRto.targetRtoMinutes) })}
            </div>
            <div className="text-xs text-text-secondary">{t('RTO_TARGET_SUB')}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">{t('RTO_TESTED_LABEL')}</div>
            <div className={`text-xl font-black mt-0.5 tabular-nums ${rpoRto.rtoStatus === 'COMPLIANT' ? 'text-success-text' : rpoRto.rtoStatus === 'NOT_TESTED' ? 'text-warning-text' : 'text-danger-text'}`}>
              {hasTestedRto ? t('RPO_VALUE_MINS', { mins: displayValue(rpoRto.testedRtoMinutes) }) : '—'}
            </div>
            <div className={`text-xs font-medium ${rpoRto.lastDrillPassRate === 100 ? 'text-success-text' : 'text-text-secondary'}`}>
              {rpoRto.lastDrillPassRate !== null ? t('RTO_PASS_RATE', { rate: rpoRto.lastDrillPassRate }) : t('RTO_NO_DRILLS')}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-surface p-3 rounded-lg border border-border">
          <div>
            <div className="text-xs text-text-secondary">{canRunDrill ? t('RTO_NEXT_DRILL_LABEL') : t('RTO_NEED_BACKUP_HINT')}</div>
            {canRunDrill && <div className="text-xs font-semibold text-text-primary">{formatTimestamp(rpoRto.nextScheduledDrill)}</div>}
          </div>
          <button
            type="button"
            onClick={onSimulateDrill}
            disabled={isSimulatingDrill || !canRunDrill}
            className="w-full sm:w-auto group inline-flex items-center justify-center gap-2 px-4 py-2 min-h-11 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all motion-safe:duration-200 shadow-card disabled:opacity-50 cursor-pointer min-w-44 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="data_overview-run-drill-btn"
          >
            {isSimulatingDrill ? (
              <>
                <RotateCcw size={13} className="motion-safe:animate-spin text-on-primary" aria-hidden="true" />
                <span>{t('RTO_RUNNING_DRILL')}</span>
              </>
            ) : (
              <>
                <span className="p-1 rounded-md bg-surface text-text-primary border border-border">
                  <Play size={12} className="fill-current" aria-hidden="true" />
                </span>
                <span>{t('RTO_RUN_DRILL')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
