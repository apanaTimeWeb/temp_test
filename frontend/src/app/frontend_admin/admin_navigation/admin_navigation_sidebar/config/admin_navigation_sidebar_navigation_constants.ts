import { ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar.url_config';
import type {
  AdminNavItem,
  AdminNavigationGroup,
} from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/types/AdminNavigationSidebarTypes';
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import {
  AlertCircle, Armchair, Award, Ban, BarChart, BarChart2, Bell,
  Building, Building2, CalendarCheck, Clock, CreditCard, DollarSign,
  FileText, History, LayoutDashboard, LayoutGrid, LifeBuoy,
  MessageCircle, MessageSquare, Phone, Receipt, RotateCcw,
  Settings, ShieldAlert, ShieldCheck, TrendingUp, UserCheck,
  UserCog, Users, Users2, WalletCards, Wrench,
} from 'lucide-react';

/** One primary sidebar destination per approved business domain; child features navigate in domain secondary navigation. */
export const ADMIN_SIDEBAR_NAV: AdminNavItem[] = [
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.DASHBOARD, icon: LayoutDashboard, label: 'Dashboard', labelKey: 'DASHBOARD' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.MEMBERS, icon: Users, label: 'Members', labelKey: 'MEMBERS' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.SEATS, icon: Armchair, label: 'Seats', labelKey: 'SEATS' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.SHIFTS, icon: Clock, label: 'Shifts', labelKey: 'SHIFTS' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.LOCKERS, icon: LayoutGrid, label: 'Lockers', labelKey: 'LOCKERS' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.FINANCE, icon: WalletCards, label: 'Finance', labelKey: 'FINANCE' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.ACCOUNTING, icon: Receipt, label: 'Accounting', labelKey: 'ACCOUNTING' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.ASSETS, icon: Building2, label: 'Assets', labelKey: 'ASSETS' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.COMMUNICATION, icon: MessageSquare, label: 'Communication', labelKey: 'COMMUNICATION' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.STAFF, icon: UserCog, label: 'Staff', labelKey: 'STAFF' },
  { href: ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES.SETTINGS, icon: Settings, label: 'Settings', labelKey: 'SETTINGS' },
];

export const ADMIN_NAVIGATION_GROUPS: AdminNavigationGroup[] = [
  {
    id: 'dashboard',
    primaryHref: ADMIN_ROUTES.DASHBOARD,
    labelKey: 'DASHBOARD',
    label: 'Dashboard',
    icon: LayoutDashboard,
    submodules: [
      { href: ADMIN_ROUTES.DASHBOARD_OVERVIEW, icon: LayoutDashboard, label: 'Dashboard Overview', labelKey: 'SUBMODULE_DASHBOARD_OVERVIEW' },
      { href: ADMIN_ROUTES.DASHBOARD_REPORTS, icon: BarChart2, label: 'Reports & Analytics', labelKey: 'SUBMODULE_DASHBOARD_REPORTS' },
    ],
  },
  {
    id: 'members',
    primaryHref: ADMIN_ROUTES.MEMBERS,
    labelKey: 'MEMBERS',
    label: 'Members',
    icon: Users,
    submodules: [
      { href: ADMIN_ROUTES.MEMBERS_DIRECTORY, icon: Users, label: 'Members Directory', labelKey: 'SUBMODULE_MEMBERS_DIRECTORY' },
      { href: ADMIN_ROUTES.MEMBERS_ENQUIRIES, icon: Phone, label: 'Enquiries', labelKey: 'SUBMODULE_MEMBERS_ENQUIRIES' },
      { href: ADMIN_ROUTES.MEMBERS_PLANS, icon: CreditCard, label: 'Plans & Packages', labelKey: 'SUBMODULE_MEMBERS_PLANS' },
      { href: ADMIN_ROUTES.MEMBERS_COUPONS, icon: Award, label: 'Coupons & Discounts', labelKey: 'SUBMODULE_MEMBERS_COUPONS' },
      { href: ADMIN_ROUTES.MEMBERS_BLACKLIST, icon: Ban, label: 'Blacklist', labelKey: 'SUBMODULE_MEMBERS_BLACKLIST' },
    ],
  },
  {
    id: 'seats',
    primaryHref: ADMIN_ROUTES.SEATS,
    labelKey: 'SEATS',
    label: 'Seats',
    icon: Armchair,
    submodules: [
      { href: ADMIN_ROUTES.SEATS_MATRIX, icon: LayoutGrid, label: 'Seat Matrix', labelKey: 'SUBMODULE_SEATS_MATRIX' },
      { href: ADMIN_ROUTES.SEATS_MANAGEMENT, icon: Armchair, label: 'Seats Management', labelKey: 'SUBMODULE_SEATS_MANAGEMENT' },
    ],
  },
  {
    id: 'shifts',
    primaryHref: ADMIN_ROUTES.SHIFTS,
    labelKey: 'SHIFTS',
    label: 'Shifts',
    icon: Clock,
    submodules: [
      { href: ADMIN_ROUTES.SHIFTS_MANAGEMENT, icon: Clock, label: 'Shifts Management', labelKey: 'SUBMODULE_SHIFTS_MANAGEMENT' },
      { href: ADMIN_ROUTES.SHIFTS_GAP, icon: TrendingUp, label: 'Shift Gap Analytics', labelKey: 'SUBMODULE_SHIFTS_GAP' },
    ],
  },
  {
    id: 'lockers',
    primaryHref: ADMIN_ROUTES.LOCKERS,
    labelKey: 'LOCKERS',
    label: 'Lockers',
    icon: LayoutGrid,
    submodules: [
      { href: ADMIN_ROUTES.LOCKERS_MATRIX, icon: LayoutGrid, label: 'Locker Matrix', labelKey: 'SUBMODULE_LOCKERS_MATRIX' },
    ],
  },
  {
    id: 'finance',
    primaryHref: ADMIN_ROUTES.FINANCE,
    labelKey: 'FINANCE',
    label: 'Finance',
    icon: WalletCards,
    submodules: [
      { href: ADMIN_ROUTES.FINANCE_PAYMENTS, icon: DollarSign, label: 'Payments', labelKey: 'SUBMODULE_FINANCE_PAYMENTS' },
      { href: ADMIN_ROUTES.FINANCE_REFUNDS, icon: RotateCcw, label: 'Refunds Approval', labelKey: 'SUBMODULE_FINANCE_REFUNDS' },
      { href: ADMIN_ROUTES.FINANCE_REFERRALS, icon: Users2, label: 'Referrals', labelKey: 'SUBMODULE_FINANCE_REFERRALS' },
      { href: ADMIN_ROUTES.FINANCE_AUTO_SUSPEND, icon: Ban, label: 'Auto Suspend & Defaulters', labelKey: 'SUBMODULE_FINANCE_AUTO_SUSPEND' },
      { href: ADMIN_ROUTES.FINANCE_SECURITY_DEPOSITS, icon: ShieldCheck, label: 'Security Deposits Ledger', labelKey: 'SUBMODULE_FINANCE_SECURITY_DEPOSITS' },
    ],
  },
  {
    id: 'accounting',
    primaryHref: ADMIN_ROUTES.ACCOUNTING,
    labelKey: 'ACCOUNTING',
    label: 'Accounting',
    icon: Receipt,
    submodules: [
      { href: ADMIN_ROUTES.ACCOUNTS_DAILY_SETTLEMENT, icon: Receipt, label: 'Daily Settlement', labelKey: 'SUBMODULE_ACCOUNTS_DAILY_SETTLEMENT' },
      { href: ADMIN_ROUTES.ACCOUNTS_EXPENSES, icon: CreditCard, label: 'Expenses', labelKey: 'SUBMODULE_ACCOUNTS_EXPENSES' },
      { href: ADMIN_ROUTES.ACCOUNTS_FINANCIAL_REPORTS, icon: BarChart, label: 'Financial Reports', labelKey: 'SUBMODULE_ACCOUNTS_FINANCIAL_REPORTS' },
      { href: ADMIN_ROUTES.ACCOUNTS_SEAT_GAP_REPORT, icon: TrendingUp, label: 'Seat Gap Report', labelKey: 'SUBMODULE_ACCOUNTS_SEAT_GAP_REPORT' },
    ],
  },
  {
    id: 'assets',
    primaryHref: ADMIN_ROUTES.ASSETS,
    labelKey: 'ASSETS',
    label: 'Assets',
    icon: Building2,
    submodules: [
      { href: ADMIN_ROUTES.ASSETS_REGISTER, icon: Building, label: 'Assets Register', labelKey: 'SUBMODULE_ASSETS_REGISTER' },
      { href: ADMIN_ROUTES.ASSETS_MAINTENANCE, icon: Wrench, label: 'Assets Maintenance', labelKey: 'SUBMODULE_ASSETS_MAINTENANCE' },
    ],
  },
  {
    id: 'communication',
    primaryHref: ADMIN_ROUTES.COMMUNICATION,
    labelKey: 'COMMUNICATION',
    label: 'Communication',
    icon: MessageSquare,
    submodules: [
      { href: ADMIN_ROUTES.COMMUNICATION_NOTICES, icon: Bell, label: 'Notices', labelKey: 'SUBMODULE_COMMUNICATION_NOTICES' },
      { href: ADMIN_ROUTES.COMMUNICATION_COMPLAINTS, icon: AlertCircle, label: 'Complaints', labelKey: 'SUBMODULE_COMMUNICATION_COMPLAINTS' },
      { href: ADMIN_ROUTES.COMMUNICATION_NOTIFICATION_CENTER, icon: MessageCircle, label: 'Notification Center', labelKey: 'SUBMODULE_COMMUNICATION_NOTIFICATION_CENTER' },
      { href: ADMIN_ROUTES.COMMUNICATION_WHATSAPP_TEMPLATES, icon: FileText, label: 'WhatsApp Templates', labelKey: 'SUBMODULE_COMMUNICATION_WHATSAPP_TEMPLATES' },
      { href: ADMIN_ROUTES.COMMUNICATION_WHATSAPP_LOGS, icon: History, label: 'WhatsApp Logs', labelKey: 'SUBMODULE_COMMUNICATION_WHATSAPP_LOGS' },
    ],
  },
  {
    id: 'staff',
    primaryHref: ADMIN_ROUTES.STAFF,
    labelKey: 'STAFF',
    label: 'Staff',
    icon: UserCog,
    submodules: [
      { href: ADMIN_ROUTES.STAFF_DIRECTORY, icon: Users, label: 'Staff & Managers', labelKey: 'SUBMODULE_STAFF_DIRECTORY' },
      { href: ADMIN_ROUTES.STAFF_ATTENDANCE, icon: CalendarCheck, label: 'Staff Attendance & Shifts', labelKey: 'SUBMODULE_STAFF_ATTENDANCE' },
      { href: ADMIN_ROUTES.STAFF_PAYROLL, icon: DollarSign, label: 'Staff Payroll & Salaries', labelKey: 'SUBMODULE_STAFF_PAYROLL' },
    ],
  },
  {
    id: 'settings',
    primaryHref: ADMIN_ROUTES.SETTINGS,
    labelKey: 'SETTINGS',
    label: 'Settings',
    icon: Settings,
    submodules: [
      { href: ADMIN_ROUTES.SETTINGS_PROFILE, icon: UserCheck, label: 'Admin Profile', labelKey: 'SUBMODULE_SETTINGS_PROFILE' },
      { href: ADMIN_ROUTES.SETTINGS_BRANCHES, icon: Building2, label: 'Branches', labelKey: 'SUBMODULE_SETTINGS_BRANCHES' },
      { href: ADMIN_ROUTES.SETTINGS_SECURITY, icon: ShieldAlert, label: 'Security & Sessions', labelKey: 'SUBMODULE_SETTINGS_SECURITY' },
      { href: ADMIN_ROUTES.SETTINGS_SUPPORT, icon: LifeBuoy, label: 'Support', labelKey: 'SUBMODULE_SETTINGS_SUPPORT' },
    ],
  },
];
