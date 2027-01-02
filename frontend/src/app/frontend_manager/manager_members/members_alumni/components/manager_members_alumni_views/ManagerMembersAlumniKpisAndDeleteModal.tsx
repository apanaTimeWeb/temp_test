'use client';

import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Award, Building2, Clock, Trash2, Users, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';

export function ManagerMembersAlumniKpiGrid({
  totalCount,
  kpis,
}: {
  totalCount: number;
  kpis: { successRate: string; officersPercent: string; avgTenure: string };
}) {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
      <div className="malm-kpi-indigo group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-primary hover:shadow-xl flex items-center justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" className="text-primary-text" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="space-y-1 relative z-10">
          <span className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{tManagerUi('kpi_total_alumni')}</span>
          <p suppressHydrationWarning className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight font-sans">{totalCount}</p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-primary-subtle text-primary-text border border-primary flex items-center justify-center shrink-0 shadow-sm motion-safe:transition-transform group-hover:scale-110 relative z-10">
          <Users size={20} className="text-primary-text" aria-hidden="true" />
        </div>
      </div>

      <div className="malm-kpi-emerald group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-success hover:shadow-xl flex items-center justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" className="text-success-text" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="space-y-1 relative z-10">
          <span className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{tManagerUi('kpi_exam_success_rate')}</span>
          <p suppressHydrationWarning className="text-2xl sm:text-3xl font-extrabold text-success-text tracking-tight font-sans">{kpis.successRate}</p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0 shadow-sm motion-safe:transition-transform group-hover:scale-110 relative z-10">
          <Award size={20} className="text-success-text" aria-hidden="true" />
        </div>
      </div>

      <div className="malm-kpi-sky group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-info hover:shadow-xl flex items-center justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" className="text-info-text" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="space-y-1 relative z-10">
          <span className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{tManagerUi('kpi_govt_psu_officers')}</span>
          <p suppressHydrationWarning className="text-2xl sm:text-3xl font-extrabold text-info-text tracking-tight font-sans">{kpis.officersPercent}</p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0 shadow-sm motion-safe:transition-transform group-hover:scale-110 relative z-10">
          <Building2 size={20} className="text-info-text" aria-hidden="true" />
        </div>
      </div>

      <div className="malm-kpi-amber group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-warning hover:shadow-xl flex items-center justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" className="text-warning-text" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="space-y-1 relative z-10">
          <span className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{tManagerUi('kpi_avg_tenure')}</span>
          <p suppressHydrationWarning className="text-2xl sm:text-3xl font-extrabold text-warning-text tracking-tight font-sans">{kpis.avgTenure}</p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0 shadow-sm motion-safe:transition-transform group-hover:scale-110 relative z-10">
          <Clock size={20} className="text-warning-text" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function ManagerMembersAlumniDeleteModal({
  deleteTarget,
  onCancel,
  onConfirm,
}: {
  deleteTarget: MembersAlumniRow | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  useModalScrollLock(Boolean(deleteTarget));
  const titleId = useId();
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!deleteTarget) return;
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus();
    };
  }, [deleteTarget, onCancel]);

  if (!deleteTarget) return null;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="w-full max-w-sm bg-overlay border border-border rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center">
        <div className="w-12 h-12 rounded-full bg-danger-bg text-danger-text border border-danger flex items-center justify-center mb-3.5 shrink-0">
          <Trash2 size={22} className="text-danger-text shrink-0" aria-hidden="true" />
        </div>
        <h3 id={titleId} className="text-base font-bold text-text-primary">{tManagerUi('delete_alumni_title')}</h3>
        <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
          {tManagerUi('delete_alumni_body', { name: deleteTarget.name, id: deleteTarget.id })}
        </p>
        <div className="grid grid-cols-2 gap-2.5 w-full mt-5">
          <button ref={cancelBtnRef} type="button" onClick={onCancel} className="mgr-btn mgr-btn-secondary min-h-11 text-xs px-3 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <X size={14} className="text-text-secondary shrink-0" aria-hidden="true" />
            <span>{tManagerUi('cancel_label')}</span>
          </button>
          <button type="button" onClick={onConfirm} className="inline-flex min-h-11 items-center justify-center gap-1.5 text-xs px-3 rounded-lg font-semibold bg-danger text-on-danger hover:opacity-90 motion-safe:transition-colors shadow-sm cursor-pointer">
            <Trash2 size={14} className="text-on-danger shrink-0" aria-hidden="true" />
            <span>{tManagerUi('delete_label')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
