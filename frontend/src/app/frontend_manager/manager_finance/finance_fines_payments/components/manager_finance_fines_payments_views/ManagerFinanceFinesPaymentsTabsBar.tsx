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
        btn: isActive ? 'bg-danger text-text-primary-foreground shadow-md ring-1 ring-danger' : 'bg-card border border-border text-text-secondary hover:text-danger hover:border-danger hover:bg-danger-bg',
        icon: isActive ? 'text-text-primary-foreground' : 'text-danger',
        badge: isActive ? 'bg-card text-danger shadow-xs' : 'bg-danger-bg text-danger border border-danger',
      };
    case 'paid':
      return {
        btn: isActive ? 'bg-success text-text-primary-foreground shadow-md ring-1 ring-success' : 'bg-card border border-border text-text-secondary hover:text-success hover:border-success hover:bg-success-bg',
        icon: isActive ? 'text-text-primary-foreground' : 'text-success',
        badge: isActive ? 'bg-card text-success shadow-xs' : 'bg-success-bg text-success border border-success',
      };
    case 'partiallyPaid':
      return {
        btn: isActive ? 'bg-warning text-text-primary-foreground shadow-md ring-1 ring-warning' : 'bg-card border border-border text-text-secondary hover:text-warning hover:border-warning hover:bg-warning-bg',
        icon: isActive ? 'text-text-primary-foreground' : 'text-warning',
        badge: isActive ? 'bg-card text-warning shadow-xs' : 'bg-warning-bg text-warning border border-warning',
      };
    case 'receipts':
      return {
        btn: isActive ? 'bg-info text-text-primary-foreground shadow-md ring-1 ring-info' : 'bg-card border border-border text-text-secondary hover:text-info hover:border-info hover:bg-info-bg',
        icon: isActive ? 'text-text-primary-foreground' : 'text-info',
        badge: isActive ? 'bg-card text-info shadow-xs' : 'bg-info-bg text-info border border-info',
      };
    default:
      return {
        btn: isActive ? 'bg-primary text-on-primary shadow-md ring-1 ring-focus-ring' : 'bg-card border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover',
        icon: isActive ? 'text-on-primary' : 'text-text-secondary',
        badge: isActive ? 'bg-primary-subtle text-text-primary shadow-xs' : 'bg-surface-muted text-text-secondary',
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
