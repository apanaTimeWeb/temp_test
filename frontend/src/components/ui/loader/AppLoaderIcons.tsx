'use client';

import {
  Armchair,
  Ban,
  Banknote,
  BarChart3,
  Bell,
  Building,
  CalendarCheck,
  ClipboardList,
  Gift,
  GraduationCap,
  Grid3X3,
  HandCoins,
  Handshake,
  History,
  IdCard,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  MessageCircle,
  MessageSquareText,
  MessageSquareWarning,
  QrCode,
  Receipt,
  RefreshCw,
  Repeat,
  Scale,
  ShieldCheck,
  Star,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wrench,
} from 'lucide-react';

export type LoaderIcon =
  | 'book'
  | 'search'
  | 'user'
  | 'issue'
  | 'return'
  | 'fine'
  | 'report'
  | 'library'
  | 'layout-dashboard'
  | 'chart-bar'
  | 'scale'
  | 'receipt'
  | 'armchair'
  | 'wrench'
  | 'clipboard-list'
  | 'user-x'
  | 'calendar-check'
  | 'qr-code'
  | 'message-square-warning'
  | 'bell'
  | 'message-circle'
  | 'message-square-text'
  | 'ban'
  | 'hand-coins'
  | 'banknote'
  | 'handshake'
  | 'refresh-cw'
  | 'shield-check'
  | 'repeat'
  | 'star'
  | 'graduation-cap'
  | 'users'
  | 'user-plus'
  | 'id-card'
  | 'user-check'
  | 'gift'
  | 'lock'
  | 'history'
  | 'grid-3x3'
  | 'building'
  | 'life-buoy'
  | 'key-round'
  | (string & {});

export function renderAppLoaderIcon(icon: LoaderIcon) {
  switch (icon) {
    case 'layout-dashboard':
      return <LayoutDashboard strokeWidth={2} aria-hidden="true" />;
    case 'chart-bar':
      return <BarChart3 strokeWidth={2} aria-hidden="true" />;
    case 'scale':
      return <Scale strokeWidth={2} aria-hidden="true" />;
    case 'receipt':
      return <Receipt strokeWidth={2} aria-hidden="true" />;
    case 'armchair':
      return <Armchair strokeWidth={2} aria-hidden="true" />;
    case 'wrench':
      return <Wrench strokeWidth={2} aria-hidden="true" />;
    case 'clipboard-list':
      return <ClipboardList strokeWidth={2} aria-hidden="true" />;
    case 'user-x':
      return <UserX strokeWidth={2} aria-hidden="true" />;
    case 'calendar-check':
      return <CalendarCheck strokeWidth={2} aria-hidden="true" />;
    case 'qr-code':
      return <QrCode strokeWidth={2} aria-hidden="true" />;
    case 'message-square-warning':
      return <MessageSquareWarning strokeWidth={2} aria-hidden="true" />;
    case 'bell':
      return <Bell strokeWidth={2} aria-hidden="true" />;
    case 'message-circle':
      return <MessageCircle strokeWidth={2} aria-hidden="true" />;
    case 'message-square-text':
      return <MessageSquareText strokeWidth={2} aria-hidden="true" />;
    case 'ban':
      return <Ban strokeWidth={2} aria-hidden="true" />;
    case 'hand-coins':
      return <HandCoins strokeWidth={2} aria-hidden="true" />;
    case 'banknote':
      return <Banknote strokeWidth={2} aria-hidden="true" />;
    case 'handshake':
      return <Handshake strokeWidth={2} aria-hidden="true" />;
    case 'refresh-cw':
      return <RefreshCw strokeWidth={2} aria-hidden="true" />;
    case 'shield-check':
      return <ShieldCheck strokeWidth={2} aria-hidden="true" />;
    case 'repeat':
      return <Repeat strokeWidth={2} aria-hidden="true" />;
    case 'star':
      return <Star strokeWidth={2} aria-hidden="true" />;
    case 'graduation-cap':
      return <GraduationCap strokeWidth={2} aria-hidden="true" />;
    case 'users':
      return <Users strokeWidth={2} aria-hidden="true" />;
    case 'user-plus':
      return <UserPlus strokeWidth={2} aria-hidden="true" />;
    case 'id-card':
      return <IdCard strokeWidth={2} aria-hidden="true" />;
    case 'user-check':
      return <UserCheck strokeWidth={2} aria-hidden="true" />;
    case 'gift':
      return <Gift strokeWidth={2} aria-hidden="true" />;
    case 'lock':
      return <Lock strokeWidth={2} aria-hidden="true" />;
    case 'history':
      return <History strokeWidth={2} aria-hidden="true" />;
    case 'grid-3x3':
      return <Grid3X3 strokeWidth={2} aria-hidden="true" />;
    case 'building':
      return <Building strokeWidth={2} aria-hidden="true" />;
    case 'life-buoy':
      return <LifeBuoy strokeWidth={2} aria-hidden="true" />;
    case 'key-round':
      return <KeyRound strokeWidth={2} aria-hidden="true" />;
    case 'search':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      );
    case 'user':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case 'issue':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          <path d="M9 9h6M13 7l2 2-2 2" />
        </svg>
      );
    case 'return':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          <path d="M15 9H9M11 7 9 9l2 2" />
        </svg>
      );
    case 'fine':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 3h12" />
          <path d="M6 8h12" />
          <path d="m6 13 8.5 8" />
          <path d="M6 13h3" />
          <path d="M9 13c6.667 0 6.667-10 0-10" />
        </svg>
      );
    case 'report':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="M7 16l4-4 3 3 5-6" />
        </svg>
      );
    case 'library':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 21v-6h6v6" />
        </svg>
      );
    case 'book':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path className="left-page" d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path className="right-page" d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
  }
}
