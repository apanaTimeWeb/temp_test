'use client';

import { FileText, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationWhatsappTemplatesKpiGridProps {
  templateCount: number;
  categoryCount: number;
  variableCount: number;
  isFiltered?: boolean;
}

export function AdminCommunicationWhatsappTemplatesKpiGrid({
  templateCount,
  categoryCount,
  variableCount,
  isFiltered = false,
}: AdminCommunicationWhatsappTemplatesKpiGridProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const filteredTag = typeof t.has === 'function' && t.has('WHATSAPP_TEMPLATES_KPI_FILTERED_TAG')
    ? t('WHATSAPP_TEMPLATES_KPI_FILTERED_TAG')
    : 'Matching active filters';
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="group relative overflow-hidden rounded-2xl border border-info bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:border-primary">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('WHATSAPP_TEMPLATES_KPI_SYSTEM_TITLE')}</span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-info-bg border-info text-info-text">
            <FileText size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
        <p data-testid="admin_communication-wa-kpi-count" className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-text-primary">{templateCount}</p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className={`inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border ${isFiltered ? 'text-warning-text bg-warning-bg border-warning' : 'text-info-text bg-info-bg border-info'}`}>
            {isFiltered ? filteredTag : t('WHATSAPP_TEMPLATES_KPI_SYSTEM_TAG')}
          </span>
        </div>
      </div>

      <div className="group relative overflow-hidden rounded-2xl border border-success bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:border-primary">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('WHATSAPP_TEMPLATES_KPI_CATEGORIES_TITLE')}</span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-success-bg border-success text-success-text">
            <Layers size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-success-text">{categoryCount}</p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-success-text bg-success-bg border-success">
            {t('WHATSAPP_TEMPLATES_KPI_CATEGORIES_TAG')}
          </span>
        </div>
      </div>

      <div className="group relative overflow-hidden rounded-2xl border border-purple-text bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:border-primary">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('WHATSAPP_TEMPLATES_KPI_TOKENS_TITLE')}</span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-purple-bg border-purple-text text-purple-text">
            <Layers size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-purple-text">{variableCount}</p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-purple-text bg-purple-bg border-purple-text">
            {t('WHATSAPP_TEMPLATES_KPI_TOKENS_TAG')}
          </span>
        </div>
      </div>
    </div>
  );
}
export default AdminCommunicationWhatsappTemplatesKpiGrid;
