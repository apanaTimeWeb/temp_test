import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { z } from 'zod';

const ManagerDashboardOverviewKpiDataSchema = z
  .object({
    title: z.string().trim().min(1),
    value: z.union([z.string(), z.number().finite()]),
    trend: z.string(),
    icon: z.enum(['Users', 'CalendarCheck', 'Phone', 'Armchair']),
  })
  .transform((item) => ({
    ...item,
    iconClass: (
      {
        Users: 'mgr-kpi-icon--primary',
        CalendarCheck: 'mgr-kpi-icon--success',
        Phone: 'mgr-kpi-icon--info',
        Armchair: 'mgr-kpi-icon--warning',
      } as const
    )[item.icon],
  }));

const ManagerDashboardOverviewSeatDataSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(['available', 'occupied', 'expiring', 'maintenance', 'broken']),
});

const ManagerDashboardOverviewActionItemSchema = z
  .object({
    title: z.enum(['Fees due today', 'Renewals due', 'New enquiries', 'Payment promises']),
    count: z.string().regex(/^\d+$/),
  })
  .transform((item) => {
    const config = {
      'Fees due today': {
        countClass: 'mgr-badge mgr-badge--danger',
        showRenew: false,
        href: MANAGER_DASHBOARD_OVERVIEW_ROUTES.FINANCE_COLLECT_FEE,
      },
      'Renewals due': {
        countClass: 'mgr-badge mgr-badge--warning',
        showRenew: true,
        href: MANAGER_DASHBOARD_OVERVIEW_ROUTES.FINANCE_RENEWALS,
      },
      'New enquiries': {
        countClass: 'mgr-badge mgr-badge--info',
        showRenew: false,
        href: MANAGER_DASHBOARD_OVERVIEW_ROUTES.CRM_ENQUIRIES,
      },
      'Payment promises': {
        countClass: 'mgr-badge mgr-badge--warning',
        showRenew: false,
        href: MANAGER_DASHBOARD_OVERVIEW_ROUTES.FINANCE_PAYMENT_PROMISES,
      },
    } as const;
    return { ...item, ...config[item.title] };
  });

const ManagerDashboardOverviewLiveShiftSchema = z.object({
  currentShiftName: z.string().trim().min(1),
  shiftTiming: z.string().trim().min(1),
  timeRemaining: z.string().trim().min(1),
  activeOccupancy: z.number().int().nonnegative(),
  totalCapacity: z.number().int().positive(),
  overstayCount: z.number().int().nonnegative(),
  floorBreakdown: z.string().optional(),
});

const ManagerDashboardOverviewCurrencyTotalSchema = z.object({
  currency: z.string().trim().length(3).default('INR'),
  cashInDrawerMinor: z.number().int(),
  digitalCollectionsMinor: z.number().int(),
  totalCollectionsMinor: z.number().int(),
});

const ManagerDashboardOverviewCashDrawerSchema = z.object({
  cashInDrawerMinor: z.number().int(),
  digitalCollectionsMinor: z.number().int(),
  totalCollectionsMinor: z.number().int(),
  currency: z.string().trim().length(3).default('INR'),
  currencyTotals: z.array(ManagerDashboardOverviewCurrencyTotalSchema).optional(),
  settlementStatus: z.enum(['pending', 'verified']),
});

const ManagerDashboardOverviewOperationalAlertsSchema = z.object({
  dropoutRiskCount: z.number().int().nonnegative(),
  facilityTicketsCount: z.number().int().nonnegative(),
  hotLeadsCount: z.number().int().nonnegative(),
});

const ManagerDashboardOverviewBirthdayStudentSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  smartId: z.string().trim().min(1),
  seat: z.string().trim().default(''),
  shift: z.string().trim().default(''),
  branch: z.string().trim().default(''),
  phone: z.string().trim().default(''),
  age: z.number().int().positive().optional(),
});

export const ManagerDashboardOverviewDataSchema = z.object({
  kpiData: z.array(ManagerDashboardOverviewKpiDataSchema),
  seatData: z.array(ManagerDashboardOverviewSeatDataSchema),
  actionItems: z.array(ManagerDashboardOverviewActionItemSchema),
  recentAdmissions: z.array(
    z.object({
      name: z.string().trim().min(1),
      smartId: z.string().trim().min(1),
      shift: z.string().trim().default(''),
      status: z.string().trim().optional(),
    }),
  ),
  recentEnquiries: z.array(
    z.object({
      id: z.string().optional(),
      name: z.string().trim().min(1),
      phone: z.string(),
      status: z.enum(['New', 'Visited', 'Interested', 'Converted', 'Lost']),
    }),
  ),
  liveShift: ManagerDashboardOverviewLiveShiftSchema.optional(),
  cashDrawer: ManagerDashboardOverviewCashDrawerSchema.optional(),
  operationalAlerts: ManagerDashboardOverviewOperationalAlertsSchema.optional(),
  birthdays: z.array(ManagerDashboardOverviewBirthdayStudentSchema).optional(),
});
