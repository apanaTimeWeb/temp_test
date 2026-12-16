// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for messaging-wallets-credit-overview and tenant wallets.
// FLOW: SuperadminMessagingWalletsCreditOverviewQueryService -> SuperadminMessagingWalletsCreditOverviewRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import type { MessagingWalletCreditProjectionItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.js';
import {
  SuperadminMessagingWalletsInternalException,
  SuperadminMessagingWalletsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-exceptions/superadmin-messaging-wallets-credit-overview-exceptions.js';

interface CreditBalanceRow {
  readonly channel: 'SMS' | 'WHATSAPP' | 'EMAIL';
  readonly available_credits: number | string;
  readonly reserved_credits: number | string;
  readonly low_balance_threshold: number | string;
}

export interface TenantMessagingWalletRecord {
  readonly id: string;
  readonly tenant: string;
  readonly code: string;
  readonly plan: string;
  readonly balance: number;
  readonly waCredits: number;
  readonly smsCredits: number;
  readonly monthlySpend: number;
  readonly status: 'Healthy' | 'Low' | 'Critical';
  readonly updatedAt: string | null;
}

export interface TenantWalletAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface QueryExecutorLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

/**
 * superadmin-messaging-wallets-credit-overview.repository implementation.
 */
@Injectable()
export class SuperadminMessagingWalletsCreditOverviewRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminMessagingWalletsInternalException(
        'MESSAGING_WALLETS.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for messaging wallets.',
      );
    }
    return this.dataSource;
  }

  /**
   * @description Queries messaging wallet credit balances from PostgreSQL.
   */
  async findAllAsync(): Promise<readonly MessagingWalletCreditProjectionItemDto[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT channel, available_credits, reserved_credits, low_balance_threshold
         FROM public.superadmin_messaging_wallets_credit_balances
         WHERE deleted_at IS NULL
         ORDER BY channel ASC`,
      )) as CreditBalanceRow[];
      return rows.map((row) => ({
        channel: row.channel,
        availableCredits: Number(row.available_credits),
        reservedCredits: Number(row.reserved_credits),
        lowBalanceThreshold: Number(row.low_balance_threshold),
      }));
    } catch (error) {
      if (error instanceof SuperadminMessagingWalletsInternalException) {
        throw error;
      }
      throw new SuperadminMessagingWalletsInternalException(
        'MESSAGING_WALLETS.QUERY_FAILED',
        'Failed to query messaging wallet credit balances from PostgreSQL.',
      );
    }
  }

  private computeWalletStatus(balance: number): 'Healthy' | 'Low' | 'Critical' {
    return balance >= 500 ? 'Healthy' : balance >= 100 ? 'Low' : 'Critical';
  }

  /**
   * @description Queries per-library tenant messaging escrow wallets from PostgreSQL.
   */
  async findTenantWalletsAsync(): Promise<TenantMessagingWalletRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT
           l.id::text AS id,
           l.name AS tenant,
           COALESCE(l.code, '') AS code,
           COALESCE(p.name, 'Standard') AS plan,
           COALESCE(w.balance_inr, 0)::int AS balance,
           COALESCE(w.wa_credits, 0)::int AS wa_credits,
           COALESCE(w.sms_credits, 0)::int AS sms_credits,
           COALESCE(w.monthly_spend_inr, 0)::int AS monthly_spend,
           w.updated_at AS updated_at
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL
           ORDER BY s.created_at DESC
           LIMIT 1
         ) sub ON true
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         LEFT JOIN public.superadmin_messaging_tenant_wallets w ON w.library_id = l.id AND w.deleted_at IS NULL
         WHERE l.deleted_at IS NULL
         ORDER BY l.name ASC
         LIMIT 200`,
      )) as Array<Record<string, unknown>>;

      return rows.map((row) => {
        const balance = Number(row.balance ?? 0);
        return {
          id: String(row.id),
          tenant: String(row.tenant ?? 'Unnamed Library'),
          code: String(row.code ?? ''),
          plan: String(row.plan ?? 'Standard'),
          balance,
          waCredits: Number(row.wa_credits ?? 0),
          smsCredits: Number(row.sms_credits ?? 0),
          monthlySpend: Number(row.monthly_spend ?? 0),
          status: this.computeWalletStatus(balance),
          updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : null,
        };
      });
    } catch (error) {
      if (error instanceof SuperadminMessagingWalletsInternalException) throw error;
      throw new SuperadminMessagingWalletsInternalException(
        'MESSAGING_WALLETS.QUERY_FAILED',
        'Failed to query tenant messaging wallets from PostgreSQL.',
      );
    }
  }

  /**
   * @description Atomically tops up a library messaging escrow wallet and appends audit/outbox entries.
   */
  async topUpTenantWalletAsync(
    libraryId: string,
    amountInr: number,
    audit: TenantWalletAuditContext,
  ): Promise<TenantMessagingWalletRecord> {
    const ds = this.assertReady();
    const additionalWaCredits = Math.floor(amountInr / 0.25);
    try {
      const executeTopUp = async (executor: QueryExecutorLike): Promise<TenantMessagingWalletRecord> => {
        const libRows = (await executor.query(
          `SELECT
             l.id::text AS id,
             l.name AS tenant,
             COALESCE(l.code, '') AS code,
             COALESCE(p.name, 'Standard') AS plan
           FROM public.libraries l
           LEFT JOIN LATERAL (
             SELECT s.plan_id
             FROM public.superadmin_saas_subscriptions s
             WHERE s.library_id = l.id AND s.deleted_at IS NULL
             ORDER BY s.created_at DESC
             LIMIT 1
           ) sub ON true
           LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
           WHERE l.id = $1::uuid AND l.deleted_at IS NULL
           LIMIT 1`,
          [libraryId],
        )) as Array<{ id: string; tenant: string; code: string; plan: string }>;

        const library = libRows[0];
        if (!library) {
          throw new SuperadminMessagingWalletsNotFoundException(
            'MESSAGING_WALLETS.NOT_FOUND',
            `Library ${libraryId} was not found.`,
          );
        }

        const prevRows = (await executor.query(
          `SELECT balance_inr, wa_credits, sms_credits, monthly_spend_inr
           FROM public.superadmin_messaging_tenant_wallets
           WHERE library_id = $1::uuid AND deleted_at IS NULL
           FOR UPDATE`,
          [libraryId],
        )) as Array<{ balance_inr: number; wa_credits: number; sms_credits: number; monthly_spend_inr: number }>;

        const prev = prevRows[0] ?? { balance_inr: 0, wa_credits: 0, sms_credits: 0, monthly_spend_inr: 0 };

        const savedRows = (await executor.query(
          `INSERT INTO public.superadmin_messaging_tenant_wallets (
             library_id, balance_inr, wa_credits, sms_credits, monthly_spend_inr, updated_at
           )
           VALUES ($1::uuid, $2, $3, 0, 0, NOW())
           ON CONFLICT (library_id) DO UPDATE SET
             balance_inr = public.superadmin_messaging_tenant_wallets.balance_inr + EXCLUDED.balance_inr,
             wa_credits = public.superadmin_messaging_tenant_wallets.wa_credits + EXCLUDED.wa_credits,
             deleted_at = NULL,
             updated_at = NOW()
           RETURNING balance_inr, wa_credits, sms_credits, monthly_spend_inr, updated_at`,
          [libraryId, amountInr, additionalWaCredits],
        )) as Array<{ balance_inr: number; wa_credits: number; sms_credits: number; monthly_spend_inr: number; updated_at: Date | string }>;

        const saved = savedRows[0] ?? {
          balance_inr: Number(prev.balance_inr) + amountInr,
          wa_credits: Number(prev.wa_credits) + additionalWaCredits,
          sms_credits: Number(prev.sms_credits),
          monthly_spend_inr: Number(prev.monthly_spend_inr),
          updated_at: new Date(),
        };

        const requestId = randomUUID();
        const eventId = randomUUID();
        let resolvedActorId: string | null = null;
        if (UUID_REGEX.test(audit.actorId)) {
          const userRows = (await executor.query(
            `SELECT id FROM public.users WHERE id = $1::uuid LIMIT 1`,
            [audit.actorId],
          )) as Array<{ id: string }>;
          if (Array.isArray(userRows) && userRows.length > 0) {
            resolvedActorId = audit.actorId;
          }
        }

        await executor.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, old_value, new_value, library_id
           )
           VALUES (gen_random_uuid(), $1, $2, 'COMMUNICATION.WALLET.TOP_UP', CURRENT_TIMESTAMP, 'SUCCESS', 'MESSAGING_WALLET', $3::uuid, $4, $5::jsonb, $6::jsonb, $3::uuid)`,
          [
            resolvedActorId,
            audit.actorRole,
            libraryId,
            requestId,
            JSON.stringify(prev),
            JSON.stringify({ amountInr, additionalWaCredits, balance: Number(saved.balance_inr), waCredits: Number(saved.wa_credits) }),
          ],
        );

        await executor.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES (gen_random_uuid(), $1, 'COMMUNICATION.WALLET.TOP_UP', $2::uuid, $3::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [eventId, libraryId, JSON.stringify({ libraryId, amountInr, additionalWaCredits, balanceInr: Number(saved.balance_inr) })],
        );

        const balance = Number(saved.balance_inr);
        return {
          id: library.id,
          tenant: library.tenant,
          code: library.code,
          plan: library.plan,
          balance,
          waCredits: Number(saved.wa_credits),
          smsCredits: Number(saved.sms_credits),
          monthlySpend: Number(saved.monthly_spend_inr),
          status: this.computeWalletStatus(balance),
          updatedAt: saved.updated_at instanceof Date ? saved.updated_at.toISOString() : String(saved.updated_at),
        };
      };

      if (typeof ds.transaction === 'function') {
        return await ds.transaction((manager) => executeTopUp(manager));
      }
      return await executeTopUp(ds);
    } catch (error) {
      if (
        error instanceof SuperadminMessagingWalletsInternalException ||
        error instanceof SuperadminMessagingWalletsNotFoundException
      ) {
        throw error;
      }
      throw new SuperadminMessagingWalletsInternalException(
        'MESSAGING_WALLETS.SAVE_FAILED',
        'Failed to top up tenant messaging wallet in PostgreSQL.',
      );
    }
  }
}
