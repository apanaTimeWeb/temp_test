import { z } from 'zod';

export const securityEventTypeSchema = z.enum([
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'ACCOUNT_LOCKED',
  'PERMISSION_CHANGED',
  'DATA_EXPORTED',
  'SUSPICIOUS_ACTIVITY',
]);

export const securitySeveritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

export const securityReportTableRecordSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  libraryCode: z.string(),
  libraryName: z.string(),
  branchName: z.string(),
  plan: z.string(),
  status: z.string(),
  paymentStatus: z.string(),
  adminName: z.string(),
  adminEmail: z.string(),
  eventType: securityEventTypeSchema,
  severity: securitySeveritySchema,
  ipAddress: z.string(),
  location: z.string(),
  details: z.string(),
});

export const securityReportsOverviewSchema = z.object({
  blockedAttempts24h: z.number().optional(),
  mfaAdoptionPercent: z.number().optional(),
  generatedAt: z.string().optional(),
  kpis: z.object({
    totalLogins: z.number(),
    failedLogins: z.number(),
    lockedAccounts: z.number(),
    permissionChanges: z.number(),
    dataExports: z.number(),
    suspiciousActivities: z.number(),
    threatDistribution: z.array(
      z.object({
        category: z.string(),
        count: z.number(),
        percentage: z.number(),
      }),
    ),
  }),
  auditTrends: z.array(
    z.object({
      period: z.string(),
      successfulLogins: z.number(),
      failedLogins: z.number(),
      threatEvents: z.number(),
    }),
  ),
  items: z.array(securityReportTableRecordSchema),
  totalCount: z.number(),
  page: z.number(),
  limit: z.number(),
  filterOptions: z.object({
    libraries: z.array(z.object({ id: z.string(), name: z.string() })),
    branches: z.array(z.object({ id: z.string(), name: z.string() })),
    plans: z.array(z.string()),
    statuses: z.array(z.string()),
    paymentStatuses: z.array(z.string()),
    admins: z.array(z.object({ id: z.string(), name: z.string() })),
  }),
});

export const securityReportExportResponseSchema = z.object({
  downloadUrl: z.string().optional(),
  exportedAt: z.string().optional(),
  format: z.string().optional(),
  message: z.string(),
  report: securityReportsOverviewSchema.optional(),
});
