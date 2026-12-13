/** Responsibility: Superadmin Support Tickets Kpi Cards; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSupportTicketsOverviewKpiCards formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
import { Clock, Flag, MessageSquare, Zap, Ticket } from 'lucide-react';
import type { SuperadminSupportTicketsKpiCardsProps } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import { useTranslations } from 'next-intl';

/**
 * Performs the superadmin support tickets overview kpi cards operation within support tickets; inputs and outputs follow the declared TypeScript contract.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminSupportTicketsKpiCardsProps.
 */
export default function SuperadminSupportTicketsOverviewKpiCards({
  openCount,
  slaBreachCount,
  avgResponse,
  totalCount,
}: SuperadminSupportTicketsKpiCardsProps) {
  const t = useTranslations('SUPERADMIN_SUPPORT_TICKETS');
  const computedTotal = totalCount ?? (openCount + 12);

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6" aria-label={t("COPY.SAMPLE_SUPPORT_TICKET_METRICS")}>
      {/* 1. Total Helpdesk Tickets */}
      <div className="group relative overflow-hidden rounded-2xl border border-primary-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-border-focus">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Total Tickets
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 group-hover:scale-110 bg-primary-subtle border-primary-border text-primary-text">
            <Ticket size={18} strokeWidth={2.3} />
          </div>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight text-primary-text">{computedTotal}</p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-primary-text bg-primary-subtle border-primary-border">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" /> All Categories & Branches
          </span>
        </div>
      </div>

      {/* 2. Open Tickets */}
      <div className="group relative overflow-hidden rounded-2xl border border-danger-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-border-focus">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            {t("COPY.SAMPLE_OPEN_TICKETS")}
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 group-hover:scale-110 bg-danger-bg border-danger-border text-danger-text">
            <MessageSquare size={18} strokeWidth={2.3} />
          </div>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight text-danger-text">{openCount}</p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-danger-text bg-danger-bg border-danger-border">
            <span className="w-1.5 h-1.5 rounded-full bg-danger-text motion-safe:animate-pulse" /> Awaiting Resolution
          </span>
        </div>
      </div>

      {/* 3. SLA Breaches */}
      <div className="group relative overflow-hidden rounded-2xl border border-warning-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-border-focus">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            {t("COPY.SAMPLE_SLA_BREACHES")}
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 group-hover:scale-110 bg-warning-bg border-warning-border text-warning-text">
            <Flag size={18} strokeWidth={2.3} />
          </div>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight text-warning-text">{slaBreachCount}</p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-warning-text bg-warning-bg border-warning-border">
            <span className={`w-1.5 h-1.5 rounded-full ${slaBreachCount > 0 ? 'bg-warning-text motion-safe:animate-pulse' : 'bg-success-text'}`} />
            {slaBreachCount > 0 ? 'Urgent Action Required' : 'All SLAs Intact'}
          </span>
        </div>
      </div>

      {/* 4. Avg Response */}
      <div className="group relative overflow-hidden rounded-2xl border border-info-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] hover:border-border-focus">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            {t("COPY.SAMPLE_AVG_RESPONSE_TIME")}
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 group-hover:scale-110 bg-info-bg border-info-border text-info-text">
            <Clock size={18} strokeWidth={2.3} />
          </div>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight text-info-text">{avgResponse}</p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-info-text bg-info-bg border-info-border">
            <Zap size={11} className="text-info-text" /> 24/7 Priority Support Desk
          </span>
        </div>
      </div>
    </section>
  );
}
