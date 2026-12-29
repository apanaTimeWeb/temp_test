'use client';
/** Responsibility: Superadmin Dashboard Kpi Card; renders interactive KPI metrics with rich jewel color themes, badges, icons, sparklines, and click-through navigation. */
import { displayValue as formatDisplayValue } from '@/lib/display_value';
import Link from 'next/link';
import { TrendingUp, AlertTriangle, ChartColumn, ArrowUpRight } from 'lucide-react';
import type { SuperadminDashboardOverviewKpiCard as SuperadminDashboardKpiCardData } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { useLocale, useTranslations } from 'next-intl';

import { SUPERADMIN_DASHBOARD_KPI_CARD_ICON_MAP } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/constants/SuperadminDashboardOverviewStaticConstants';
import { FormatCompactCurrency } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewFormatters';

// Generates an SVG sparkline path
const generateSparkline = (title: string) => {
  return `M0,32 Q${15 + (title.length % 10)},${42 - (title.length % 15)} ${35 + (title.length % 10)},22 T${75 + (title.length % 10)},26 T${115 + (title.length % 10)},12 T150,6`;
};

interface KpiThemeConfig {
  cardBorderBg: string;
  iconBox: string;
  iconColor: string;
  strokeColor: string;
  progressGradient: string;
}

const THEME_PALETTES: Record<string, KpiThemeConfig> = {
  indigo: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-primary-subtle border-border',
    iconColor: 'text-primary-text',
    strokeColor: 'text-primary-text',
    progressGradient: 'bg-primary',
  },
  emerald: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-success-bg border-border',
    iconColor: 'text-success-text',
    strokeColor: 'text-success-text',
    progressGradient: 'bg-success',
  },
  amber: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-warning-bg border-border',
    iconColor: 'text-warning-text',
    strokeColor: 'text-warning-text',
    progressGradient: 'bg-warning',
  },
  rose: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-danger-bg border-border',
    iconColor: 'text-danger-text',
    strokeColor: 'text-danger-text',
    progressGradient: 'bg-danger',
  },
  sky: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-info-bg border-border',
    iconColor: 'text-info-text',
    strokeColor: 'text-info-text',
    progressGradient: 'bg-info',
  },
  cyan: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-info-bg border-border',
    iconColor: 'text-info-text',
    strokeColor: 'text-info-text',
    progressGradient: 'bg-info',
  },
  teal: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-success-bg border-border',
    iconColor: 'text-success-text',
    strokeColor: 'text-success-text',
    progressGradient: 'bg-success',
  },
  purple: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-purple-bg border-border',
    iconColor: 'text-purple-text',
    strokeColor: 'text-purple-text',
    progressGradient: 'bg-primary',
  },
  violet: {
    cardBorderBg: 'border-border bg-card shadow-card hover:border-border-focus',
    iconBox: 'bg-purple-bg border-border',
    iconColor: 'text-purple-text',
    strokeColor: 'text-purple-text',
    progressGradient: 'bg-primary',
  },
};

const ICON_TO_THEME: Record<string, string> = {
  building: 'indigo',
  store: 'teal',
  check_circle: 'emerald',
  power_off: 'rose',
  git_branch: 'cyan',
  shield_check: 'purple',
  user_check: 'violet',
  groups: 'emerald',
  currency_rupee: 'amber',
  receipt: 'rose',
  pending_actions: 'amber',
  hard_drive: 'sky',
};

export default function SuperadminDashboardOverviewKpiCard({
  title,
  titleKey,
  value,
  valueMinor,
  currencyCode,
  icon,
  subtitle,
  subtitleKey,
  subtitleAmountMinor,
  subtitleCurrencyCode,
  trend,
  progress,
  alert,
  alertKey,
  href,
  colorTheme,
}: SuperadminDashboardKpiCardData) {
  const t = useTranslations('SUPERADMIN_DASHBOARD');
  const locale = useLocale();

  const displayValue = valueMinor !== undefined && currencyCode ? FormatCompactCurrency(valueMinor, currencyCode, locale) : value;
  const displaySubtitle = subtitleAmountMinor !== undefined && subtitleCurrencyCode && subtitleKey
    ? t(subtitleKey, { amount: FormatCompactCurrency(subtitleAmountMinor, subtitleCurrencyCode, locale) })
    : subtitleKey ? t(subtitleKey) : subtitle;
  const displayTitle = titleKey ? t(titleKey) : title;
  const Icon = SUPERADMIN_DASHBOARD_KPI_CARD_ICON_MAP[icon as keyof typeof SUPERADMIN_DASHBOARD_KPI_CARD_ICON_MAP] ?? ChartColumn;
  const sparklinePath = generateSparkline(title);

  const themeKey = colorTheme ?? ICON_TO_THEME[icon] ?? 'indigo';
  const theme = THEME_PALETTES[themeKey] ?? THEME_PALETTES.indigo;

  const cardContent = (
    <div className={`sa-kpi-card group relative h-full overflow-hidden rounded-2xl border p-5 sm:p-6 motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.015] cursor-pointer ${theme.cardBorderBg}`}>
      {/* Decorative sparkline using theme-specific accent color */}
      <svg aria-hidden="true" className={`absolute bottom-0 right-0 w-36 h-20 opacity-20 group-hover:opacity-35 motion-safe:transition-opacity motion-reduce:transition-none motion-safe:duration-500 pointer-events-none ${theme.strokeColor}`} viewBox="0 0 150 45">
        <path d={sparklinePath} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>

      <div className="flex items-start justify-between relative z-10 gap-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-text-secondary uppercase tracking-wider leading-tight break-words">{displayTitle}</p>
          {href && (
            <ArrowUpRight size={14} className="text-text-secondary group-hover:text-text-primary motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 motion-safe:transition-all shrink-0" />
          )}
        </div>
        <div className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110 ${theme.iconBox}`}>
          <Icon aria-hidden="true" size={20} className={theme.iconColor} />
        </div>
      </div>

      <div className="relative z-10 mt-3 sm:mt-4">
        <p suppressHydrationWarning className="sa-kpi-value text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">
          {formatDisplayValue(displayValue)}
        </p>

        <div className="mt-3 flex items-center gap-2 flex-wrap">
          {trend && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-border shadow-xs">
              <TrendingUp size={12} className="text-success-text" />
              <span>{trend}</span>
            </span>
          )}

          {alert && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-border shadow-xs">
              <AlertTriangle size={12} className="text-danger-text" />
              <span>{alertKey ? t(alertKey) : alert}</span>
            </span>
          )}

          {(subtitle || (subtitleAmountMinor !== undefined && subtitleCurrencyCode)) && (
            <span suppressHydrationWarning className="text-xs font-medium text-text-secondary">{displaySubtitle}</span>
          )}
        </div>

        {progress !== undefined && (
          <div className="mt-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-text-secondary mb-1">
              <span>Capacity Utilized</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.round(Math.min(100, Math.max(0, progress)))}%` }}
                className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-700 ${theme.progressGradient}`}
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t("COPY.PROGRESS_FOR_NAME", { name: displayTitle })}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full no-underline outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-2xl">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
