'use client';

import { ShieldCheck, ShieldX, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerFinanceTrustScoresKpiGridProps {
  scoredCount: number;
  lowTrustCount: number;
  avgTrustScore: number;
  scoredLabel: string;
  lowTrustLabel: string;
  avgLabel: string;
}

export default function ManagerFinanceTrustScoresKpiGrid({
  scoredCount,
  lowTrustCount,
  avgTrustScore,
  scoredLabel,
  lowTrustLabel,
  avgLabel,
}: ManagerFinanceTrustScoresKpiGridProps) {
  const tManagerUi = useTranslations('manager.manager_trust_scores.ui');

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
      <div className="fin-kpi-card fin-trust-kpi-card--indigo group relative overflow-hidden rounded-2xl border p-4 sm:p-5 motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="fin-trust-kpi-spark absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{scoredLabel}</span>
            <div className="fin-trust-kpi-icon w-10 h-10 rounded-xl border flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-sm">
              <Users size={20} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary font-sans">{scoredCount}</div>
              <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-primary">
                {tManagerUi('kpi_total_ranked_badge')}
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">{tManagerUi('kpi_total_ranked_caption')}</p>
          </div>
        </div>
      </div>

      <div className="fin-kpi-card fin-kpi-card--danger fin-trust-kpi-card--rose group relative overflow-hidden rounded-2xl border p-4 sm:p-5 motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="fin-trust-kpi-spark absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{lowTrustLabel}</span>
            <div className="fin-trust-kpi-icon w-10 h-10 rounded-xl border flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-sm">
              <ShieldX size={20} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-danger-text font-sans">{lowTrustCount}</div>
              <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-danger-bg text-danger-text border border-danger">
                {tManagerUi('kpi_high_risk_badge')}
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">{tManagerUi('kpi_high_risk_caption')}</p>
          </div>
        </div>
      </div>

      <div className="fin-kpi-card fin-trust-kpi-card--emerald group relative overflow-hidden rounded-2xl border p-4 sm:p-5 motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="fin-trust-kpi-spark absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{avgLabel}</span>
            <div className="fin-trust-kpi-icon w-10 h-10 rounded-xl border flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-sm">
              <ShieldCheck size={20} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-success-text font-sans">
                {avgTrustScore}<span className="text-sm font-normal text-success-text opacity-80">/100</span>
              </div>
              <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-success-bg text-success-text border border-success">
                {tManagerUi('kpi_campus_standing_badge')}
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">{tManagerUi('kpi_campus_standing_caption')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
