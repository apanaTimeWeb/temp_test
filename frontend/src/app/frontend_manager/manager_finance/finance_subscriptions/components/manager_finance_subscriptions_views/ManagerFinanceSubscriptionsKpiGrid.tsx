'use client';

import { AlertTriangle, CheckCircle, Clock, CreditCard, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SubscriptionsMetrics {
  total: number;
  active: number;
  expiringSoon: number;
  expiredOrSuspended: number;
  totalDuesMinor: number;
  countWithDues: number;
}

interface ManagerFinanceSubscriptionsKpiGridProps {
  metrics: SubscriptionsMetrics;
  formatCurrency: (amount: number) => string;
  hasError?: boolean;
}

export default function ManagerFinanceSubscriptionsKpiGrid({
  metrics,
  formatCurrency,
  hasError = false,
}: ManagerFinanceSubscriptionsKpiGridProps) {
  const tUi = useTranslations('manager.manager_subscriptions.ui');
  const cards = [
    { key: 'total', variant: 'indigo', label: tUi('subscriptions'), value: hasError ? '—' : String(metrics.total), valCls: 'text-text-primary', sub: tUi('all_plans'), subCls: 'text-text-secondary ml-1.5', Icon: Users, span2: false },
    { key: 'active', variant: 'emerald', label: tUi('active'), value: hasError ? '—' : String(metrics.active), valCls: 'text-success-text', sub: tUi('active'), subCls: 'text-text-secondary ml-1.5', Icon: CheckCircle, span2: false },
    { key: 'expiring', variant: 'amber', label: tUi('expiring_soon'), value: hasError ? '—' : String(metrics.expiringSoon), valCls: 'text-warning-text', sub: tUi('expiring_in_15_days'), subCls: 'text-text-secondary ml-1.5', Icon: Clock, span2: false },
    { key: 'action', variant: 'rose', label: tUi('expired'), value: hasError ? '—' : String(metrics.expiredOrSuspended), valCls: 'text-danger-text', sub: tUi('suspended'), subCls: 'text-text-secondary ml-1.5', Icon: AlertTriangle, span2: false },
    { key: 'dues', variant: 'purple', label: tUi('due_inr'), value: hasError ? '—' : formatCurrency(metrics.totalDuesMinor), valCls: 'text-purple-text', sub: hasError ? '—' : `${metrics.countWithDues}`, subCls: 'text-danger-text block font-semibold mt-0.5', Icon: CreditCard, span2: true },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {cards.map(({ key, variant, label, value, valCls, sub, subCls, Icon, span2 }) => (
        <div
          key={key}
          className={`fin-sub-kpi-card--${variant} group relative overflow-hidden p-3.5 sm:p-4 rounded-2xl border motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between ${span2 ? 'col-span-2 sm:col-span-1' : ''}`}
        >
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{label}</span>
            <div className="fin-sub-kpi-icon w-8 h-8 rounded-lg border flex items-center justify-center motion-safe:transition-transform group-hover:scale-110">
              <Icon size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-2.5 relative z-10">
            <span className={`text-xl sm:text-2xl font-extrabold tracking-tight font-sans ${valCls}`}>{value}</span>
            <span className={`text-xs ${subCls}`}>{sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
