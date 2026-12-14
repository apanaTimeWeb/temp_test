'use client';

import { CheckCheck, Clock, AlertCircle, Send, ShieldCheck } from 'lucide-react';

interface ManagerCommunicationWhatsappLogsKpisProps {
  totalCount: number;
  deliveredCount: number;
  sentCount: number;
  failedCount: number;
  tManagerUi: (k: string) => string;
}

export function ManagerCommunicationWhatsappLogsKpis({
  totalCount,
  deliveredCount,
  sentCount,
  failedCount,
  tManagerUi,
}: ManagerCommunicationWhatsappLogsKpisProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className="mgr-card p-4 flex items-center justify-between border border-border bg-card">
        <div>
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{tManagerUi('total_messages')}</p>
          <p className="text-2xl font-black text-text-primary mt-1">{totalCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center border border-border">
          <Send size={18} />
        </div>
      </div>
      <div className="mgr-card p-4 flex items-center justify-between border border-success bg-success-bg">
        <div>
          <p className="text-xs font-semibold text-success uppercase tracking-wider">{tManagerUi('delivered')}</p>
          <p className="text-2xl font-black text-success mt-1">{deliveredCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-success-bg text-success flex items-center justify-center border border-success">
          <CheckCheck size={18} />
        </div>
      </div>
      <div className="mgr-card p-4 flex items-center justify-between border border-info bg-info-bg">
        <div>
          <p className="text-xs font-semibold text-info uppercase tracking-wider">{tManagerUi('sent')}</p>
          <p className="text-2xl font-black text-info mt-1">{sentCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-info-bg text-info flex items-center justify-center border border-info">
          <Clock size={18} />
        </div>
      </div>
      <div className="mgr-card p-4 flex items-center justify-between border border-danger bg-danger-bg">
        <div>
          <p className="text-xs font-semibold text-danger uppercase tracking-wider">{tManagerUi('failed')}</p>
          <p className="text-2xl font-black text-danger mt-1">{failedCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger flex items-center justify-center border border-danger">
          <AlertCircle size={18} />
        </div>
      </div>
    </div>
  );
}
