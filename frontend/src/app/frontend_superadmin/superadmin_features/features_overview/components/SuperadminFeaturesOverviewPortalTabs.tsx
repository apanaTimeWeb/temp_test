// RESPONSIBILITY: Accessible 3-tab portal scope switcher (Commercial Bundles 16 | Admin Portal 34 | Manager Portal 36).
'use client';

import { Layers, ShieldCheck, UserCog } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { FeaturePortalScope } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';

interface SuperadminFeaturesOverviewPortalTabsProps {
  readonly activeTab: FeaturePortalScope;
  readonly onChangeTab: (tab: FeaturePortalScope) => void;
  readonly bundleCount: number;
  readonly adminCount: number;
  readonly managerCount: number;
}

export default function SuperadminFeaturesOverviewPortalTabs({
  activeTab,
  onChangeTab,
  bundleCount,
  adminCount,
  managerCount,
}: SuperadminFeaturesOverviewPortalTabsProps) {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');

  const tabs = [
    { id: 'BOTH' as const, label: t('tab_bundles'), count: bundleCount, Icon: Layers },
    { id: 'ADMIN' as const, label: t('tab_admin'), count: adminCount, Icon: ShieldCheck },
    { id: 'MANAGER' as const, label: t('tab_manager'), count: managerCount, Icon: UserCog },
  ];

  return (
    <div
      role="tablist"
      aria-label={t('portal_tabs_aria')}
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-card"
    >
      {tabs.map(({ id, label, count, Icon }) => {
        const selected = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={selected}
            data-testid={`superadmin_features-portal-tab-${id.toLowerCase()}`}
            onClick={() => onChangeTab(id)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
              selected
                ? 'border-border bg-primary text-on-primary shadow-card'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
          >
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
            <span>{label}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                selected ? 'bg-surface text-text-primary' : 'bg-card text-text-secondary border border-border'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
