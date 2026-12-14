'use client';
import type { FC } from 'react';
import { Palette } from 'lucide-react';

interface SuperadminSettingsBrandingHeaderBannerProps {
  title: string;
  subtitle: string;
}

export const SuperadminSettingsBrandingHeaderBanner: FC<SuperadminSettingsBrandingHeaderBannerProps> = ({
  title,
  subtitle,
}) => (
  <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5">
    <div className="space-y-1.5 relative min-w-0">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-bg border border-border text-xs font-semibold text-purple-text">
        <Palette size={12} />
        <span>Interactive White-Label Engine</span>
      </div>
      <h1 className="text-xl sm:text-2xl font-bold text-text-primary flex items-center gap-3 tracking-tight">
        <Palette size={26} className="text-purple-text shrink-0" />
        <span>{title}</span>
      </h1>
      <p className="text-text-secondary text-xs sm:text-sm max-w-2xl leading-relaxed">{subtitle}</p>
    </div>
    <div className="flex items-center gap-2.5 text-xs text-text-primary bg-surface border border-border rounded-xl px-4 py-2 self-start md:self-auto shrink-0 shadow-card relative">
      <span className="h-2.5 w-2.5 rounded-full bg-success motion-safe:animate-pulse" />
      <span className="font-semibold text-primary-text">Live Simulator Sandbox</span>
    </div>
  </div>
);
