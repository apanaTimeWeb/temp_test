'use client';
// RESPONSIBILITY: Render localized WhatsApp log delivery KPI cards using semantic WCAG contrast pairs.

import { AlertCircle, CheckCheck, Clock, Send } from 'lucide-react';

interface ManagerCommunicationWhatsappLogsKpisProps {
  totalCount: number;
  deliveredCount: number;
  sentCount: number;
  pendingCount?: number;
  failedCount: number;
  isError?: boolean;
  isLoading?: boolean;
  tManagerUi: (k: string) => string;
}

export function ManagerCommunicationWhatsappLogsKpis({
  totalCount,
  deliveredCount,
  sentCount,
  pendingCount = 0,
  failedCount,
  isError = false,
  isLoading = false,
  tManagerUi,
}: ManagerCommunicationWhatsappLogsKpisProps) {
  const fmt = (val: number) => (isError ? '—' : isLoading ? '…' : String(val));

  return (
    <div data-testid="manager_whatsapp_logs-kpis" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
      <div className="rounded-2xl p-4 flex items-center justify-between border border-border bg-card shadow-card">
        <div>
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            {tManagerUi('total_messages')}
          </p>
          <p className="text-2xl font-black text-text-primary mt-1">{fmt(totalCount)}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-surface text-text-primary flex items-center justify-center border border-border shrink-0">
          <Send size={18} aria-hidden="true" />
        </div>
      </div>
      <div className="rounded-2xl p-4 flex items-center justify-between border border-success bg-success-bg">
        <div>
          <p className="text-xs font-semibold text-success-text uppercase tracking-wider">
            {tManagerUi('delivered')}
          </p>
          <p className="text-2xl font-black text-success-text mt-1">{fmt(deliveredCount)}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-card text-success-text flex items-center justify-center border border-success shrink-0">
          <CheckCheck size={18} aria-hidden="true" />
        </div>
      </div>
      <div className="rounded-2xl p-4 flex items-center justify-between border border-info bg-info-bg">
        <div>
          <p className="text-xs font-semibold text-info-text uppercase tracking-wider">
            {tManagerUi('sent')}
          </p>
          <p className="text-2xl font-black text-info-text mt-1">{fmt(sentCount)}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-card text-info-text flex items-center justify-center border border-info shrink-0">
          <Clock size={18} aria-hidden="true" />
        </div>
      </div>
      <div className="rounded-2xl p-4 flex items-center justify-between border border-warning bg-warning-bg">
        <div>
          <p className="text-xs font-semibold text-warning-text uppercase tracking-wider">
            {tManagerUi('queued_pending_kpi')}
          </p>
          <p className="text-2xl font-black text-warning-text mt-1">{fmt(pendingCount)}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-card text-warning-text flex items-center justify-center border border-warning shrink-0">
          <Clock size={18} aria-hidden="true" />
        </div>
      </div>
      <div className="rounded-2xl p-4 flex items-center justify-between border border-danger bg-danger-bg">
        <div>
          <p className="text-xs font-semibold text-danger-text uppercase tracking-wider">
            {tManagerUi('failed')}
          </p>
          <p className="text-2xl font-black text-danger-text mt-1">{fmt(failedCount)}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-card text-danger-text flex items-center justify-center border border-danger shrink-0">
          <AlertCircle size={18} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
