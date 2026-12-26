// RESPONSIBILITY: Pure alert builder mapping failed invoices, expiring subscriptions, dead-letter jobs, and failed logins (Rule 75 <= 120L).
// FLOW: SuperadminDashboardOverviewService -> superadmin-dashboard-overview-alerts.mapper.ts

import {
  minorUnitsToMajorWhole,
  toIsoDateOnly,
  toIsoTimestamp,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview.mapper.js';
import type {
  DashboardExpiringSubRow,
  DashboardFailedJobRow,
  DashboardInvoiceAlertRow,
  DashboardLoginRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

export function buildOperationalAlerts(params: {
  failedInvoiceRows: readonly DashboardInvoiceAlertRow[];
  expiringSubRows: readonly DashboardExpiringSubRow[];
  failedJobRows: readonly DashboardFailedJobRow[];
  loginRows: readonly DashboardLoginRow[];
}) {
  return [
    ...params.failedInvoiceRows.map((inv) => {
      const amountMajor = minorUnitsToMajorWhole(inv.amount_minor);
      return {
        id: `inv-${inv.id}`,
        type: 'payment_failure' as const,
        severity: 'critical' as const,
        title: `Payment ${inv.payment_status || 'FAILED'}: ${inv.library_name || 'Library'}`,
        description: `Invoice ${inv.id.slice(0, 8)} requires billing collection follow-up.`,
        timestamp: toIsoTimestamp(inv.updated_at),
        entityName: inv.library_name || 'Library',
        amount: amountMajor > 0 ? `₹${amountMajor.toLocaleString('en-IN')}` : undefined,
        actionLabel: 'Review Billing',
        actionHref: '/superadmin/superadmin_billing/billing_invoices',
      };
    }),
    ...params.expiringSubRows.map((sub) => ({
      id: `sub-${sub.id}`,
      type: 'subscription_expiring' as const,
      severity: 'high' as const,
      title: `Subscription Expiring: ${sub.library_name || 'Library'}`,
      description: `${sub.plan_name || 'Subscription'} expires on ${toIsoDateOnly(sub.expires_at)}.`,
      timestamp: toIsoTimestamp(sub.expires_at),
      entityName: sub.library_name || 'Library',
      actionLabel: 'View Subscription',
      actionHref: '/superadmin/superadmin_subscriptions/subscriptions_overview',
    })),
    ...params.failedJobRows.map((job) => ({
      id: `job-${job.id}`,
      type: 'job_failure' as const,
      severity: 'high' as const,
      title: `Dead-letter event: ${job.event_type}`,
      description: `Outbox event ${job.id.slice(0, 8)} stopped after ${Number(job.attempt_count ?? 0)} attempt(s).`,
      timestamp: toIsoTimestamp(job.updated_at || job.created_at),
      entityName: 'Platform',
      actionLabel: 'View Audit',
      actionHref: '/superadmin/superadmin_security/security_audit_logs',
    })),
    ...params.loginRows
      .filter((l) => l.status?.toUpperCase() !== 'SUCCESS')
      .map((l) => ({
        id: `alert-${l.id}`,
        type: 'failed_login' as const,
        severity: 'warning' as const,
        title: `Failed login attempt: ${l.email || 'Unknown user'}`,
        description: `Authentication status ${l.status || 'FAILED'} recorded from ${l.ip_address || 'unknown IP'}.`,
        timestamp: toIsoTimestamp(l.created_at),
        entityName: l.display_name || l.email || 'User',
        actionLabel: 'View Security',
        actionHref: '/superadmin/superadmin_security/security_overview',
      })),
  ];
}
