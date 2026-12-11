// RESPONSIBILITY: Persistence layer for subscriptions-active-subscribers (read): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService | SuperadminSubscriptionsActiveSubscribersSearchRepository -> SuperadminSubscriptionsActiveSubscribersReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { ActiveSubscribersReadStoragePort } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/contracts/core-contracts.stub.js';
import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

/**
 * superadmin-subscriptions-active-subscribers-read.repository implementation.
 */
@Injectable()
export class SuperadminSubscriptionsActiveSubscribersReadRepository
  implements ActiveSubscribersReadStoragePort
{
  private records: SuperadminActiveSubscriberRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(records: readonly SuperadminActiveSubscriberRecord[]): void {
    this.records = [...records];
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly SuperadminActiveSubscriberRecord[] {
    return this.records;
  }

  /**
   * @description Executes findByIds operation.
   * @returns Operation result.
   */
  findByIds(ids: readonly string[]): readonly SuperadminActiveSubscriberRecord[] {
    const idSet = new Set(ids);
    return this.records.filter((r) => idSet.has(r.id));
  }

  async list(filters: {
    search?: string;
    status?: string;
    plan?: string;
    cycle?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminActiveSubscriberRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const status = filters.status?.trim() ?? '';
    const plan = filters.plan?.trim().toLowerCase() ?? '';
    const cycle = filters.cycle?.trim() ?? '';

    let sourceRecords: readonly SuperadminActiveSubscriberRecord[] = this.records;
    if (this.dataSource?.isInitialized) {
      try {
        const dbRows = await this.dataSource.query(
          `SELECT s.id::text AS id,
                  COALESCE(l.name, 'Library Account') AS tenant,
                  COALESCE(l.admin_email, '') AS email,
                  COALESCE(p.name, 'Starter') AS plan,
                  s.billing_cycle AS billing_cycle,
                  s.status AS status,
                  COALESCE(s.recurring_amount_minor, 0)::text AS recurring_amount_minor,
                  s.renewal_date::text AS renewal_date,
                  s.auto_renewal AS auto_renewal,
                  s.grace_period_days AS grace_period_days
           FROM public.superadmin_saas_subscriptions s
           LEFT JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id
           WHERE s.deleted_at IS NULL
           ORDER BY s.created_at DESC, s.id DESC`,
        );
        if (Array.isArray(dbRows) && dbRows.length > 0) {
          sourceRecords = dbRows.map((row: Record<string, unknown>) => {
            const rawStatus = String(row.status ?? 'ACTIVE').toUpperCase();
            const statusMap: Record<string, SuperadminActiveSubscriberRecord['status']> = {
              ACTIVE: 'Active',
              TRIAL: 'Trial',
              PAST_DUE: 'Past Due',
              GRACE_PERIOD: 'Grace Period',
              SUSPENDED: 'Suspended',
              CANCELLED: 'Cancelled',
              EXPIRED: 'Expired',
            };
            const cycleRaw = String(row.billing_cycle ?? 'MONTHLY').toUpperCase();
            const cycle: SuperadminActiveSubscriberRecord['cycle'] = cycleRaw === 'YEARLY' ? 'Yearly' : 'Monthly';
            return {
              id: String(row.id ?? ''),
              tenant: String(row.tenant ?? 'Library Account'),
              email: row.email ? String(row.email) : undefined,
              plan: String(row.plan ?? 'Starter'),
              cycle,
              status: statusMap[rawStatus] ?? 'Active',
              mrr: Math.round(Number(row.recurring_amount_minor ?? 0) / 100),
              renewalDate: row.renewal_date ? String(row.renewal_date) : undefined,
              autoRenewal: Boolean(row.auto_renewal),
              gracePeriodDays: Number(row.grace_period_days ?? 0),
            };
          });
        }
      } catch {
        // Fallback to in-memory records when table is absent in unit environments
      }
    }

    const filtered = sourceRecords.filter((item) => {
      if (search) {
        const hay = `${item.id} ${item.tenant} ${item.plan} ${item.email ?? ''} ${item.billingContact ?? ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (status && status !== 'ALL' && item.status !== status) {
        return false;
      }
      if (plan && plan !== 'all' && item.plan.toLowerCase() !== plan) {
        return false;
      }
      if (cycle && cycle !== 'ALL' && item.cycle !== cycle) {
        return false;
      }
      return true;
    });

    const start = (filters.page - 1) * filters.limit;
    return {
      items: filtered.slice(start, start + filters.limit),
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }
}
