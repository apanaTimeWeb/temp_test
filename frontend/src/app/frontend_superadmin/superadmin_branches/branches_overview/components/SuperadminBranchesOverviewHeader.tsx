'use client';
// RESPONSIBILITY: Render hero header with primary Create Branch CTA and export actions.
import { useTranslations } from 'next-intl';
import { GitBranch, Plus, ShieldCheck, Download, FileSpreadsheet, Printer, Armchair, RefreshCw } from 'lucide-react';

interface SuperadminBranchesOverviewHeaderProps {
  onCreateBranch: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function SuperadminBranchesOverviewHeader({
  onCreateBranch,
  onExportCsv,
  onExportExcel,
  onPrint,
  onRefresh,
  isRefreshing = false,
}: SuperadminBranchesOverviewHeaderProps) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  return (
    <div className="w-full max-w-full min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
              {t('BADGE_MULTI_BRANCH')}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
              <Armchair size={11} className="text-primary-text" aria-hidden="true" />
              {t('BADGE_INFRA')}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border">
              <ShieldCheck size={11} aria-hidden="true" /> {t('BADGE_SUPERADMIN')}
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary flex items-center gap-2.5">
              <GitBranch className="text-text-primary shrink-0" size={28} aria-hidden="true" />
              <span>{t('TITLE')}</span>
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-text-secondary w-full leading-relaxed">{t('SUBTITLE')}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex min-h-11 min-w-11 items-center justify-center p-2.5 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('REFRESH')}
                aria-label={t('REFRESH')}
              >
                <RefreshCw size={15} className={isRefreshing ? 'motion-safe:animate-spin text-text-primary' : ''} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex min-h-11 min-w-11 items-center justify-center p-2.5 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
              title={t('EXPORT_CSV_LABEL')}
              aria-label={t('EXPORT_CSV_LABEL')}
            >
              <Download size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex min-h-11 min-w-11 items-center justify-center p-2.5 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
              title={t('EXPORT_EXCEL_LABEL')}
              aria-label={t('EXPORT_EXCEL_LABEL')}
            >
              <FileSpreadsheet size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex min-h-11 min-w-11 items-center justify-center p-2.5 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
              title={t('PRINT_LABEL')}
              aria-label={t('PRINT_LABEL')}
            >
              <Printer size={15} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onCreateBranch}
            id="superadmin-create-branch-btn"
            className="inline-flex min-h-11 items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs sm:text-sm font-bold shadow-sm motion-safe:transition-all motion-safe:hover:scale-[1.02] motion-safe:active:scale-95 cursor-pointer"
          >
            <Plus size={16} className="text-on-primary" aria-hidden="true" />
            <span>{t('CREATE_BRANCH')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
