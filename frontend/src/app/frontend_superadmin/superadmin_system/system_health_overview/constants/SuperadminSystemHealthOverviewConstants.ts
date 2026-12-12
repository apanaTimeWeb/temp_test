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
  requests: 'text-warning',
  latency: 'text-info',
  errors: 'text-danger',
  websockets: 'text-info',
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
    border: 'border-emerald-500/25 hover:border-emerald-500/45',
    bg: 'bg-gradient-to-br from-white dark:from-[#061e14]/95 via-white dark:via-[#08281a]/90 to-slate-50 dark:to-[#0c3624]/80',
    shadow: 'shadow-lg shadow-slate-200/60 dark:shadow-emerald-950/30 hover:shadow-xl hover:shadow-emerald-950/45',
    glow: 'bg-emerald-500/10 group-hover:bg-emerald-500/25',
    iconBox: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
    valueColor: 'text-emerald-600 dark:text-emerald-400',
    unitColor: 'text-emerald-700 dark:text-emerald-300/80',
    badge: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    pulseDot: 'bg-emerald-400',
    sparkline: 'from-emerald-500/40 to-emerald-400',
    sparklineHover: 'group-hover:from-emerald-500/70 group-hover:to-teal-300',
    progressBar: 'from-emerald-500 via-teal-400 to-emerald-300',
  },
  latency: {
    border: 'border-amber-500/25 hover:border-amber-500/45',
    bg: 'bg-gradient-to-br from-white dark:from-[#1c1408]/95 via-white dark:via-[#1c1408]/90 to-slate-50 dark:to-[#2c200c]/80',
    shadow: 'shadow-lg shadow-slate-200/60 dark:shadow-amber-950/30 hover:shadow-xl hover:shadow-amber-950/45',
    glow: 'bg-amber-500/10 group-hover:bg-amber-500/25',
    iconBox: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    valueColor: 'text-amber-600 dark:text-amber-400',
    unitColor: 'text-amber-700 dark:text-amber-300/80',
    badge: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/25',
    pulseDot: 'bg-amber-400',
    sparkline: 'from-amber-500/40 to-amber-400',
    sparklineHover: 'group-hover:from-amber-500/70 group-hover:to-yellow-300',
    progressBar: 'from-amber-500 via-orange-400 to-amber-300',
  },
  errors: {
    border: 'border-rose-500/25 hover:border-rose-500/45',
    bg: 'bg-gradient-to-br from-white dark:from-[#1c0810]/95 via-white dark:via-[#1c0810]/90 to-slate-50 dark:to-[#2c0c1a]/80',
    shadow: 'shadow-lg shadow-slate-200/60 dark:shadow-rose-950/30 hover:shadow-xl hover:shadow-rose-950/45',
    glow: 'bg-rose-500/10 group-hover:bg-rose-500/25',
    iconBox: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
    valueColor: 'text-rose-600 dark:text-rose-400',
    unitColor: 'text-rose-700 dark:text-rose-300/80',
    badge: 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/25',
    pulseDot: 'bg-rose-400',
    sparkline: 'from-rose-500/40 to-rose-400',
    sparklineHover: 'group-hover:from-rose-500/70 group-hover:to-rose-300',
    progressBar: 'from-rose-500 via-red-400 to-rose-300',
  },
  websockets: {
    border: 'border-cyan-500/25 hover:border-cyan-500/45',
    bg: 'bg-gradient-to-br from-white dark:from-[#081822]/95 via-white dark:via-[#081822]/90 to-slate-50 dark:to-[#0d2636]/80',
    shadow: 'shadow-lg shadow-slate-200/60 dark:shadow-cyan-950/30 hover:shadow-xl hover:shadow-cyan-950/45',
    glow: 'bg-cyan-500/10 group-hover:bg-cyan-500/25',
    iconBox: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400',
    valueColor: 'text-cyan-600 dark:text-cyan-400',
    unitColor: 'text-cyan-700 dark:text-cyan-300/80',
    badge: 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
    pulseDot: 'bg-cyan-400',
    sparkline: 'from-cyan-500/40 to-cyan-400',
    sparklineHover: 'group-hover:from-cyan-500/70 group-hover:to-sky-300',
    progressBar: 'from-cyan-500 via-sky-400 to-cyan-300',
  },
};
