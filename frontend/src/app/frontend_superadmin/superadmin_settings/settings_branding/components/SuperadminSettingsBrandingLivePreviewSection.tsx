'use client';

import type { RefObject } from 'react';
import { SuperadminSettingsBrandingCard as Card } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCard';
import { SuperadminSettingsBrandingCardHeader as CardHeader } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardHeader';
import { SuperadminSettingsBrandingCardTitle as CardTitle } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardTitle';
import { SuperadminSettingsBrandingCardDescription as CardDescription } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardDescription';
import { SuperadminSettingsBrandingCardContent as CardContent } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardContent';
import { SuperadminSettingsBrandingLivePreviewCards } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingLivePreviewCards';

interface LivePreviewSectionProps {
  containerRef: RefObject<HTMLDivElement>;
  activePreviewTab: 'all' | 'sidebar' | 'login' | 'idcard';
  setActivePreviewTab: (tab: 'all' | 'sidebar' | 'login' | 'idcard') => void;
  libraryName: string;
  tagline: string;
  logoUrl?: string | null;
  tCopy: (key: string) => string;
}

export default function SuperadminSettingsBrandingLivePreviewSection({
  containerRef,
  activePreviewTab,
  setActivePreviewTab,
  libraryName,
  tagline,
  logoUrl,
  tCopy,
}: LivePreviewSectionProps) {
  return (
    <div ref={containerRef} className="xl:col-span-7 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>{tCopy('COPY.LIVE_PREVIEW')}</CardTitle>
              <CardDescription>{tCopy('COPY.SEE_HOW_YOUR_BRANDING_LOOKS_ACROSS_DIFFERENT_PARTS_OF_THE_APP')}</CardDescription>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-surface border border-border shadow-sm self-start sm:self-auto shrink-0">
              {(['all', 'sidebar', 'login', 'idcard'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={activePreviewTab === tab}
                  onClick={() => setActivePreviewTab(tab)}
                  className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-semibold motion-safe:transition-all cursor-pointer capitalize ${
                    activePreviewTab === tab
                      ? 'bg-primary-subtle text-primary-text border border-border-focus shadow-sm font-bold'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {tab === 'all' ? 'All Views' : tab === 'idcard' ? 'Smart ID' : tab}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <SuperadminSettingsBrandingLivePreviewCards
            libraryName={libraryName}
            tagline={tagline}
            logoUrl={logoUrl}
            activeTab={activePreviewTab}
            tCopy={tCopy}
          />
        </CardContent>
      </Card>
    </div>
  );
}
