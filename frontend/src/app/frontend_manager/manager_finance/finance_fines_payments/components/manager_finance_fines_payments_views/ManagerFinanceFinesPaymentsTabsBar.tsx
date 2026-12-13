'use client';

import type { LucideIcon } from 'lucide-react';

export interface FinesTabItem {
  id: string;
  labelKey: string;
  icon: LucideIcon;
  count: number | null;
}

interface ManagerFinanceFinesPaymentsTabsBarProps {
  tabs: FinesTabItem[];
  activeTab: string;
  getTabLabel: (labelKey: string) => string;
  onSelectTab: (tabId: string) => void;
}

function getTabStyles(tabId: string, isActive: boolean) {
  switch (tabId) {
    case 'pending':
      return {
        btn: isActive ? 'bg-danger text-primary-foreground shadow-md ring-1 ring-danger' : 'bg-card border border-border text-secondary hover:text-danger hover:border-danger/40 hover:bg-danger-bg',
        icon: isActive ? 'text-primary-foreground' : 'text-danger',
        badge: isActive ? 'bg-card text-danger shadow-xs' : 'bg-danger-bg text-danger border border-danger/20',
      };
    case 'paid':
      return {
        btn: isActive ? 'bg-success text-primary-foreground shadow-md ring-1 ring-success' : 'bg-card border border-border text-secondary hover:text-success hover:border-success/40 hover:bg-success-bg',
        icon: isActive ? 'text-primary-foreground' : 'text-success',
        badge: isActive ? 'bg-card text-success shadow-xs' : 'bg-success-bg text-success border border-success/20',
      };
    case 'partiallyPaid':
      return {
        btn: isActive ? 'bg-warning text-primary-foreground shadow-md ring-1 ring-warning' : 'bg-card border border-border text-secondary hover:text-warning hover:border-warning/40 hover:bg-warning-bg',
        icon: isActive ? 'text-primary-foreground' : 'text-warning',
        badge: isActive ? 'bg-card text-warning shadow-xs' : 'bg-warning-bg text-warning border border-warning/20',
      };
    case 'receipts':
      return {
        btn: isActive ? 'bg-info text-primary-foreground shadow-md ring-1 ring-info' : 'bg-card border border-border text-secondary hover:text-info hover:border-info/40 hover:bg-info-bg',
        icon: isActive ? 'text-primary-foreground' : 'text-info',
        badge: isActive ? 'bg-card text-info shadow-xs' : 'bg-info-bg text-info border border-info/20',
      };
    default:
      return {
        btn: isActive ? 'bg-primary text-on-primary shadow-md ring-1 ring-primary' : 'bg-card border border-border text-secondary hover:text-primary hover:bg-surface-hover',
        icon: isActive ? 'text-on-primary' : 'text-secondary',
        badge: isActive ? 'bg-primary-subtle text-primary shadow-xs' : 'bg-muted text-secondary',
      };
  }
}

export default function ManagerFinanceFinesPaymentsTabsBar({
  tabs,
  activeTab,
  getTabLabel,
  onSelectTab,
}: ManagerFinanceFinesPaymentsTabsBarProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-border">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const tabStyle = getTabStyles(tab.id, isActive);
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-pressed={isActive}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer ${tabStyle.btn}`}
          >
            <tab.icon size={15} className={tabStyle.icon} />
            <span>{getTabLabel(tab.labelKey)}</span>
            {tab.count !== null && (
              <span className={`px-2 py-0.5 rounded-full text-micro font-bold ${tabStyle.badge}`}>{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
