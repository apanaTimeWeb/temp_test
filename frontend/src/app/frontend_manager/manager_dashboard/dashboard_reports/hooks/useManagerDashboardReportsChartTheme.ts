'use client';
// RESPONSIBILITY: Provide theme-aware chart tokens read dynamically from globals.css CSS variables for ApexCharts.

import { useEffect, useState } from 'react';

export interface ManagerReportsChartTheme {
  isDark: boolean;
  primary: string;
  success: string;
  warning: string;
  info: string;
  secondary: string;
  danger: string;
  grid: string;
  tooltipBg: string;
  textSecondary: string;
  textPrimary: string;
  cardBg: string;
  donutSliceColors: string[];
}

function readCssToken(style: CSSStyleDeclaration | null, name: string, fallback: string): string {
  const value = style?.getPropertyValue(name).trim();
  return value || fallback;
}

const DEFAULT_THEME: ManagerReportsChartTheme = {
  isDark: false,
  primary: 'var(--chart-primary)',
  success: 'var(--chart-success)',
  warning: 'var(--chart-warning)',
  info: 'var(--chart-info)',
  secondary: 'var(--chart-secondary)',
  danger: 'var(--chart-danger)',
  grid: 'var(--chart-grid)',
  tooltipBg: 'var(--chart-tooltip-bg)',
  textSecondary: 'var(--color-text-secondary)',
  textPrimary: 'var(--color-text-primary)',
  cardBg: 'var(--chart-surface)',
  donutSliceColors: [
    'var(--chart-primary)',
    'var(--chart-success)',
    'var(--chart-warning)',
    'var(--chart-info)',
    'var(--chart-secondary)',
    'var(--chart-danger)',
  ],
};

function readActiveChartTheme(): ManagerReportsChartTheme {
  if (typeof document === 'undefined') return DEFAULT_THEME;
  const root = document.documentElement;
  const isDark = root.classList.contains('dark');
  const style = window.getComputedStyle(root);
  const primary = readCssToken(style, '--chart-primary', DEFAULT_THEME.primary);
  const success = readCssToken(style, '--chart-success', DEFAULT_THEME.success);
  const warning = readCssToken(style, '--chart-warning', DEFAULT_THEME.warning);
  const info = readCssToken(style, '--chart-info', DEFAULT_THEME.info);
  const secondary = readCssToken(style, '--chart-secondary', DEFAULT_THEME.secondary);
  const danger = readCssToken(style, '--chart-danger', DEFAULT_THEME.danger);

  return {
    isDark,
    primary,
    success,
    warning,
    info,
    secondary,
    danger,
    grid: readCssToken(style, '--chart-grid', DEFAULT_THEME.grid),
    tooltipBg: readCssToken(style, '--chart-tooltip-bg', DEFAULT_THEME.tooltipBg),
    textSecondary: readCssToken(style, '--color-text-secondary', DEFAULT_THEME.textSecondary),
    textPrimary: readCssToken(style, '--color-text-primary', DEFAULT_THEME.textPrimary),
    cardBg: readCssToken(style, '--chart-surface', DEFAULT_THEME.cardBg),
    donutSliceColors: [primary, success, warning, info, secondary, danger],
  };
}

export function useManagerDashboardReportsChartTheme(): ManagerReportsChartTheme {
  const [theme, setTheme] = useState<ManagerReportsChartTheme>(DEFAULT_THEME);

  useEffect(() => {
    const updateTheme = () => setTheme(readActiveChartTheme());
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  return theme;
}
