// RESPONSIBILITY: Zod boundary validation schema for Superadmin Dashboard Overview live API payloads.
// FLOW: api/superadmin_dashboard_overview.api.ts -> superadminDashboardOverviewLivePayloadSchema -> useSuperadminDashboardOverview.

import { z } from 'zod';

const countsSchema = z
  .object({
    totalLibraries: z.number().optional(),
    activeLibraries: z.number().optional(),
    suspendedLibraries: z.number().optional(),
    totalBranches: z.number().optional(),
    activeBranches: z.number().optional(),
    totalAdmins: z.number().optional(),
    totalStaff: z.number().optional(),
    activeUsers: z.number().optional(),
  })
  .optional();

const infraHealthSchema = z
  .object({
    uptime: z.string(),
    activeUsers: z.number(),
    apiLatency: z.string(),
    lastBackup: z.string(),
    serverStatus: z.enum(['healthy', 'degraded', 'down']),
    apiErrorRate: z.string(),
    databaseStatus: z.enum(['healthy', 'degraded', 'down']),
    dbConnections: z.string(),
    dbReadLatency: z.string(),
    dbWriteLatency: z.string(),
    backupSize: z.string(),
    backupStatus: z.enum(['success', 'running', 'warning', 'failed', 'none']),
    failedJobsCount: z.number(),
    pendingJobsCount: z.number().optional(),
  })
  .optional();

const filterOptionSchema = z.object({
  value: z.string(),
  label: z.string(),
  libraryId: z.string().nullable().optional(),
});

export const superadminDashboardOverviewLivePayloadSchema = z.object({
  activeLibraries: z.number().optional(),
  activeSubscriptions: z.number().optional(),
  totalMrrInr: z.number().optional(),
  openSupportTickets: z.number().optional(),
  systemHealthScore: z.number().optional(),
  generatedAt: z.string().optional(),
  counts: countsSchema,
  filterOptions: z
    .object({
      accounts: z.array(filterOptionSchema),
      branches: z.array(filterOptionSchema),
      plans: z.array(filterOptionSchema),
    })
    .optional(),
  infraHealth: infraHealthSchema,
  recentLibraries: z.array(z.any()).optional(),
  recentBranches: z.array(z.any()).optional(),
  pendingBranches: z.array(z.any()).optional(),
  pendingUpgrades: z.array(z.any()).optional(),
  alerts: z.array(z.any()).optional(),
  openTickets: z.array(z.any()).optional(),
  adminLogins: z.array(z.any()).optional(),
  superadminActivities: z.array(z.any()).optional(),
  recentActivities: z.array(z.any()).optional(),
});

export type SuperadminDashboardOverviewValidatedPayload = z.infer<
  typeof superadminDashboardOverviewLivePayloadSchema
>;
