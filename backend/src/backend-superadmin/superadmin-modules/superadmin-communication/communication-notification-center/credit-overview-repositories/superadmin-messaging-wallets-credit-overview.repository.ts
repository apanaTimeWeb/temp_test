// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for messaging-wallets-credit-overview and tenant wallets (Rule 75 <= 200L).
// FLOW: SuperadminMessagingWalletsCreditOverviewQueryService -> SuperadminMessagingWalletsCreditOverviewRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import type { MessagingWalletCreditProjectionItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.js';
import {
  SuperadminMessagingWalletsInternalException,
  SuperadminMessagingWalletsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-exceptions/superadmin-messaging-wallets-credit-overview-exceptions.js';
import {
  computeWalletStatus,
  writeWalletTopUpAuditAndOutbox,
  type QueryExecutorLike,
  type TenantMessagingWalletRecord,
  type TenantWalletAuditContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-repositories/superadmin-messaging-wallets-credit-overview-helpers.js';

export type { TenantMessagingWalletRecord, TenantWalletAuditContext };

/**
 * Authoritative PostgreSQL repository for messaging wallet credits and tenant escrow top-ups.
 */
@Injectable()
export class SuperadminMessagingWalletsCreditOverviewRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminMessagingWalletsInternalException('MESSAGING_WALLETS.DATASOURCE_UNAVAILABLE', 'Authoritative PostgreSQL DataSource is not initialized for messaging wallets.');
    }
    return this.dataSource;
  }

  /**
   * Aggregates live messaging credit balances per channel from public.superadmin_messaging_tenant_wallets.
   */
  async findAllAsync(): Promise<readonly MessagingWalletCreditProjectionItemDto[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT
           COALESCE(SUM(wa_credits), 0)::bigint AS wa_credits,
           COALESCE(SUM(sms_credits), 0)::bigint AS sms_credits
         FROM public.superadmin_messaging_tenant_wallets
         WHERE deleted_at IS NULL`,
      )) as Array<{ wa_credits?: string | number; sms_credits?: string | number }>;
      const agg = rows[0] ?? {};
      return [
        { channel: 'SMS', availableCredits: Number(agg.sms_credits ?? 0), reservedCredits: 0, lowBalanceThreshold: 500 },
        { channel: 'WHATSAPP', availableCredits: Number(agg.wa_credits ?? 0), reservedCredits: 0, lowBalanceThreshold: 1000 },
      ];
    } catch (error) {
      if (error instanceof SuperadminMessagingWalletsInternalException) throw error;
      throw new SuperadminMessagingWalletsInternalException('MESSAGING_WALLETS.QUERY_FAILED', 'Failed to query messaging wallet credit balances from PostgreSQL.');
    }
  }

  /**
   * Queries per-library tenant messaging escrow wallets from PostgreSQL.
   */
  async findTenantWalletsAsync(): Promise<TenantMessagingWalletRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT l.id::text AS id, l.name AS tenant, COALESCE(l.code, '') AS code, COALESCE(p.name, 'Standard') AS plan,
                COALESCE(w.balance_inr, 0)::int AS balance, COALESCE(w.wa_credits, 0)::int AS wa_credits,
                COALESCE(w.sms_credits, 0)::int AS sms_credits, COALESCE(w.monthly_spend_inr, 0)::int AS monthly_spend,
                w.updated_at AS updated_at
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL ORDER BY s.created_at DESC LIMIT 1
         ) sub ON true
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         LEFT JOIN public.superadmin_messaging_tenant_wallets w ON w.library_id = l.id AND w.deleted_at IS NULL
         WHERE l.deleted_at IS NULL ORDER BY l.name ASC, l.id ASC LIMIT 200`,
      )) as Array<Record<string, unknown>>;

      return rows.map((row) => {
        const balance = Number(row.balance ?? 0);
        return {
          id: String(row.id),
          tenant: row.tenant ? String(row.tenant) : '',
          code: String(row.code ?? ''),
          plan: String(row.plan ?? 'Standard'),
          balance,
          waCredits: Number(row.wa_credits ?? 0),
          smsCredits: Number(row.sms_credits ?? 0),
          monthlySpend: Number(row.monthly_spend ?? 0),
          status: computeWalletStatus(balance),
          updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : null,
        };
      });
    } catch (error) {
      if (error instanceof SuperadminMessagingWalletsInternalException) throw error;
      throw new SuperadminMessagingWalletsInternalException('MESSAGING_WALLETS.QUERY_FAILED', 'Failed to query tenant messaging wallets from PostgreSQL.');
    }
  }

  /**
   * Atomically tops up an active library messaging escrow wallet (exact integer credits: 1 INR = 4 WA credits).
   */
  async topUpTenantWalletAsync(libraryId: string, amountInr: number, audit: TenantWalletAuditContext): Promise<TenantMessagingWalletRecord> {
    const ds = this.assertReady();
    const additionalWaCredits = Math.trunc(amountInr) * 4;
    try {
      const executeTopUp = async (executor: QueryExecutorLike): Promise<TenantMessagingWalletRecord> => {
        const libRows = (await executor.query(
          `SELECT l.id::text AS id, l.name AS tenant, COALESCE(l.code, '') AS code, COALESCE(p.name, 'Standard') AS plan
           FROM public.libraries l
           LEFT JOIN LATERAL (
             SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
             WHERE s.library_id = l.id AND s.deleted_at IS NULL ORDER BY s.created_at DESC LIMIT 1
           ) sub ON true
           LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
           WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
          [libraryId],
        )) as Array<{ id: string; tenant: string; code: string; plan: string }>;
        const library = libRows[0];
        if (!library) {
          throw new SuperadminMessagingWalletsNotFoundException('MESSAGING_WALLETS.NOT_FOUND', `Library ${libraryId} was not found.`);
        }

        const prevRows = (await executor.query(
          `SELECT balance_inr, wa_credits, sms_credits, monthly_spend_inr
           FROM public.superadmin_messaging_tenant_wallets
           WHERE library_id = $1::uuid AND deleted_at IS NULL FOR UPDATE`,
          [libraryId],
        )) as Array<{ balance_inr: number; wa_credits: number; sms_credits: number; monthly_spend_inr: number }>;
        const prev = prevRows[0] ?? { balance_inr: 0, wa_credits: 0, sms_credits: 0, monthly_spend_inr: 0 };

        const rawSaved = await executor.query(
          `INSERT INTO public.superadmin_messaging_tenant_wallets (library_id, balance_inr, wa_credits, sms_credits, monthly_spend_inr, updated_at)
           VALUES ($1::uuid, $2, $3, 0, 0, NOW())
           ON CONFLICT (library_id) DO UPDATE SET
             balance_inr = public.superadmin_messaging_tenant_wallets.balance_inr + EXCLUDED.balance_inr,
             wa_credits = public.superadmin_messaging_tenant_wallets.wa_credits + EXCLUDED.wa_credits,
             updated_at = NOW()
           WHERE public.superadmin_messaging_tenant_wallets.deleted_at IS NULL
           RETURNING balance_inr, wa_credits, sms_credits, monthly_spend_inr, updated_at`,
          [libraryId, amountInr, additionalWaCredits],
        );
        const savedRows = (Array.isArray(rawSaved) && rawSaved.length === 2 && Array.isArray(rawSaved[0]) && typeof rawSaved[1] === 'number'
          ? rawSaved[0]
          : (Array.isArray(rawSaved) ? rawSaved : [])) as Array<{ balance_inr: number; wa_credits: number; sms_credits: number; monthly_spend_inr: number; updated_at: Date | string }>;
        const saved = savedRows[0];
        if (!saved) {
          throw new SuperadminMessagingWalletsNotFoundException('MESSAGING_WALLETS.NOT_FOUND', `Active messaging wallet for library ${libraryId} was not found.`);
        }

        const balance = Number(saved.balance_inr);
        const waCredits = Number(saved.wa_credits);
        await writeWalletTopUpAuditAndOutbox(executor, { libraryId, amountInr, additionalWaCredits, prev, balanceInr: balance, waCredits, audit });
        return {
          id: library.id,
          tenant: library.tenant,
          code: library.code,
          plan: library.plan,
          balance,
          waCredits,
          smsCredits: Number(saved.sms_credits),
          monthlySpend: Number(saved.monthly_spend_inr),
          status: computeWalletStatus(balance),
          updatedAt: saved.updated_at instanceof Date ? saved.updated_at.toISOString() : String(saved.updated_at),
        };
      };

      return typeof ds.transaction === 'function' ? await ds.transaction((manager) => executeTopUp(manager)) : await executeTopUp(ds);
    } catch (error) {
      if (error instanceof SuperadminMessagingWalletsInternalException || error instanceof SuperadminMessagingWalletsNotFoundException) throw error;
      throw new SuperadminMessagingWalletsInternalException('MESSAGING_WALLETS.SAVE_FAILED', 'Failed to top up tenant messaging wallet in PostgreSQL.');
    }
  }
}
