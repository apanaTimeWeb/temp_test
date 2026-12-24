// RESPONSIBILITY: Define stable module-owned constants for system health overview; it does not perform I/O or mutate feature state.
// FLOW: Feature consumers -> superadmin_system/system_health_overview/constants/SuperadminSystemHealthOverviewConstants.ts -> typed constants -> component/hook/config behavior.
import { AlertTriangle, Clock, CreditCard, Globe, MessageCircle, Cloud, Wifi, Zap } from 'lucide-react';

/** Feature-local visual mapping; sample business/telemetry records are in the mocks folder. */
export const SUPERADMIN_SYSTEM_HEALTH_NETWORK_ICONS = {
  requests: Zap,
  latency: Clock,
  errors: AlertTriangle,
  websockets: Wifi,
} as const;

export const SUPERADMIN_SYSTEM_HEALTH_NETWORK_COLORS = {
  requests: 'text-warning-text',
  latency: 'text-info-text',
  errors: 'text-danger-text',
  websockets: 'text-info-text',
} as const;

export const SUPERADMIN_SYSTEM_HEALTH_INTEGRATION_ICONS = {
  'payment-gateway': CreditCard,
  'messaging-api': MessageCircle,
  'backup-storage': Cloud,
  'email-service': Globe,
} as const;

export interface KpiCardTheme {
  border: string;
  bg: string;
  shadow: string;
  glow: string;
  iconBox: string;
  valueColor: string;
  unitColor: string;
  badge: string;
  pulseDot: string;
  sparkline: string;
  sparklineHover: string;
  progressBar: string;
}

export const SUPERADMIN_SYSTEM_HEALTH_KPI_THEMES: Record<string, KpiCardTheme> = {
  requests: {
    border: 'border-success hover:border-border-focus',
    bg: 'bg-card',
    shadow: 'shadow-sm',
    glow: 'bg-success-bg',
    iconBox: 'bg-success-bg border-success text-success-text',
    valueColor: 'text-success-text',
    unitColor: 'text-success-text',
    badge: 'text-success-text bg-success-bg border-success',
    pulseDot: 'bg-success-text',
    sparkline: 'from-primary/40 to-primary',
    sparklineHover: 'group-hover:from-primary/70 group-hover:to-primary',
    progressBar: 'from-primary to-primary',
  },
  latency: {
    border: 'border-warning hover:border-border-focus',
    bg: 'bg-card',
    shadow: 'shadow-sm',
    glow: 'bg-warning-bg',
    iconBox: 'bg-warning-bg border-warning text-warning-text',
    valueColor: 'text-warning-text',
    unitColor: 'text-warning-text',
    badge: 'text-warning-text bg-warning-bg border-warning',
    pulseDot: 'bg-warning-text',
    sparkline: 'from-primary/40 to-primary',
    sparklineHover: 'group-hover:from-primary/70 group-hover:to-primary',
    progressBar: 'from-primary to-primary',
  },
  errors: {
    border: 'border-danger hover:border-border-focus',
    bg: 'bg-card',
    shadow: 'shadow-sm',
    glow: 'bg-danger-bg',
    iconBox: 'bg-danger-bg border-danger text-danger-text',
    valueColor: 'text-danger-text',
    unitColor: 'text-danger-text',
    badge: 'text-danger-text bg-danger-bg border-danger',
    pulseDot: 'bg-danger-text',
    sparkline: 'from-primary/40 to-primary',
    sparklineHover: 'group-hover:from-primary/70 group-hover:to-primary',
    progressBar: 'from-primary to-primary',
  },
  websockets: {
    border: 'border-info hover:border-border-focus',
    bg: 'bg-card',
    shadow: 'shadow-sm',
    glow: 'bg-info-bg',
    iconBox: 'bg-info-bg border-info text-info-text',
    valueColor: 'text-info-text',
    unitColor: 'text-info-text',
    badge: 'text-info-text bg-info-bg border-info',
    pulseDot: 'bg-info-text',
    sparkline: 'from-primary/40 to-primary',
    sparklineHover: 'group-hover:from-primary/70 group-hover:to-primary',
    progressBar: 'from-primary to-primary',
  },
};
