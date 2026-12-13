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
          <p className="text-xs font-semibold text-secondary uppercase tracking-wider">{tManagerUi('total_messages')}</p>
          <p className="text-2xl font-black text-primary mt-1">{totalCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary flex items-center justify-center border border-border">
          <Send size={18} />
        </div>
      </div>
      <div className="mgr-card p-4 flex items-center justify-between border border-success/20 bg-success/5">
        <div>
          <p className="text-xs font-semibold text-success uppercase tracking-wider">{tManagerUi('delivered')}</p>
          <p className="text-2xl font-black text-success mt-1">{deliveredCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center border border-success/20">
          <CheckCheck size={18} />
        </div>
      </div>
      <div className="mgr-card p-4 flex items-center justify-between border border-info/20 bg-info/5">
        <div>
          <p className="text-xs font-semibold text-info uppercase tracking-wider">{tManagerUi('sent')}</p>
          <p className="text-2xl font-black text-info mt-1">{sentCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-info/10 text-info flex items-center justify-center border border-info/20">
          <Clock size={18} />
        </div>
      </div>
      <div className="mgr-card p-4 flex items-center justify-between border border-danger/20 bg-danger/5">
        <div>
          <p className="text-xs font-semibold text-danger uppercase tracking-wider">{tManagerUi('failed')}</p>
          <p className="text-2xl font-black text-danger mt-1">{failedCount}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-danger/10 text-danger flex items-center justify-center border border-danger/20">
          <AlertCircle size={18} />
        </div>
      </div>
    </div>
  );
}
