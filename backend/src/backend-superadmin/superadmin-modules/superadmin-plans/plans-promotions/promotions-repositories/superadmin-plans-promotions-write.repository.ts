// RESPONSIBILITY: Conditional owner-local persistence primitives (insert, CAS replace, lockCurrent, softDelete) for MASTER_DB promotions.
// FLOW: ActivationService | WriteService -> WriteRepository -> PostgreSQL (superadmin_saas_promotions)

import { randomUUID } from 'node:crypto';

import { ConflictException, InternalServerErrorException } from '@nestjs/common';

import {
  mapPromotion,
  own,
  uuid,
  validatePromotionDraft,
  type PromotionSnapshot,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

export interface WriteTransaction {
  readonly queryRunner?: { readonly isTransactionActive: boolean } | null;
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}
export interface WriteReceipt { readonly id: string; readonly revision: number; }

const fields = [
  'code',
  'description',
  'active',
  'discount_kind',
  'discount_amount_minor',
  'currency',
  'discount_percent',
  'expires_at',
  'max_uses',
  'applicable_plan_ids',
] as const;

const insertTypes = [
  'text',
  'text',
  'boolean',
  'text',
  'bigint',
  'char(3)',
  'numeric(7,4)',
  'timestamptz',
  'integer',
  'uuid[]',
] as const;

const placeholders = insertTypes.map((type, i) => `$${i + 2}::${type}`).join(', ');
const assignments = fields.map((field, i) => `${field}=$${i + 3}::${insertTypes[i]}`).join(', ');
const columns = 'id::text AS id,code,description,active,discount_kind,discount_amount_minor::text AS discount_amount_minor,currency,discount_percent::text AS discount_percent,expires_at,max_uses,applicable_plan_ids,revision';

const values = (candidate: PromotionSnapshot): unknown[] => [
  candidate.code,
  candidate.description,
  candidate.active,
  candidate.discountKind,
  candidate.discountAmountMinor,
  candidate.currency,
  candidate.discountPercent,
  candidate.expiresAt,
  candidate.maxUses,
  candidate.applicablePlanIds ? [...candidate.applicablePlanIds] : null,
];

const isUniqueViolation = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
};

export class SuperadminPlansPromotionsWriteRepository {
  constructor(private readonly masterDatabase: string) {
    if (!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase)) {
      throw new InternalServerErrorException('PROMOTIONS.DATABASE.CONFIG_INVALID');
    }
  }

  private async verify(transaction: WriteTransaction): Promise<void> {
    if (transaction.queryRunner?.isTransactionActive !== true) {
      throw new InternalServerErrorException('PROMOTIONS.WRITE.TRANSACTION_REQUIRED');
    }
    const rows = await transaction.query("SELECT current_database() AS database_name,current_setting('transaction_read_only',true) AS read_only");
    const error = 'PROMOTIONS.WRITE.DATABASE_MISMATCH';
    if (!Array.isArray(rows) || rows.length !== 1 || own(rows[0], 'database_name', error) !== this.masterDatabase || own(rows[0], 'read_only', error) !== 'off') {
      throw new InternalServerErrorException(error);
    }
    if (transaction.queryRunner?.isTransactionActive !== true) {
      throw new InternalServerErrorException('PROMOTIONS.WRITE.TRANSACTION_REQUIRED');
    }
  }

  private receipt(rows: unknown, id: string, revision: number, conflict: boolean): WriteReceipt {
    const error = 'PROMOTIONS.WRITE.RESULT_INVALID';
    if (Array.isArray(rows) && rows.length === 0 && conflict) {
      throw new InternalServerErrorException('PROMOTIONS.REVISION.CONFLICT');
    }
    if (!Array.isArray(rows) || rows.length !== 1 || own(rows[0], 'id', error) !== id || own(rows[0], 'revision', error) !== revision) {
      throw new InternalServerErrorException(error);
    }
    return Object.freeze({ id, revision });
  }

  async lockCurrent(transaction: WriteTransaction, id: unknown, expectedRevision: unknown): Promise<PromotionSnapshot> {
    if (!uuid(id) || typeof expectedRevision !== 'number' || !Number.isInteger(expectedRevision) || expectedRevision < 0 || expectedRevision > 2147483647) {
      throw new InternalServerErrorException('PROMOTIONS.WRITE.INPUT_INVALID');
    }
    await this.verify(transaction);
    const rows = await transaction.query(
      `SELECT ${columns} FROM public.superadmin_saas_promotions WHERE id=$1::uuid AND revision=$2 AND deleted_at IS NULL AND current_database()=$3 AND current_setting('transaction_read_only',true)='off' FOR UPDATE`,
      [id, expectedRevision, this.masterDatabase],
    );
    if (transaction.queryRunner?.isTransactionActive !== true) throw new InternalServerErrorException('PROMOTIONS.WRITE.TRANSACTION_REQUIRED');
    if (Array.isArray(rows) && rows.length === 0) throw new InternalServerErrorException('PROMOTIONS.REVISION.CONFLICT');
    const error = 'PROMOTIONS.WRITE.RESULT_INVALID';
    if (!Array.isArray(rows) || rows.length !== 1) throw new InternalServerErrorException(error);
    const descriptor = Object.getOwnPropertyDescriptor(rows, '0');
    if (!descriptor || !('value' in descriptor)) throw new InternalServerErrorException(error);
    const snapshot = mapPromotion(descriptor.value);
    if (snapshot.id !== id || snapshot.revision !== expectedRevision) throw new InternalServerErrorException(error);
    return snapshot;
  }

  private async runWrite(transaction: WriteTransaction, sql: string, parameters: unknown[]): Promise<unknown> {
    try {
      return await transaction.query(sql, parameters);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('PROMOTIONS.CODE.CONFLICT');
      }
      throw error;
    }
  }

  async insert(transaction: WriteTransaction, draft: unknown): Promise<WriteReceipt> {
    const id = randomUUID();
    const candidate = validatePromotionDraft(id, 0, draft);
    const parameters = [id, ...values(candidate), this.masterDatabase];
    await this.verify(transaction);
    const sql = `WITH inserted AS (INSERT INTO public.superadmin_saas_promotions (id, ${fields.join(', ')}, revision) SELECT $1::uuid, ${placeholders}, 0 WHERE current_database()=$${fields.length + 2} AND current_setting('transaction_read_only',true)='off' RETURNING id, revision) SELECT id::text AS id, revision FROM inserted`;
    return this.receipt(await this.runWrite(transaction, sql, parameters), id, 0, false);
  }

  async replace(transaction: WriteTransaction, id: unknown, expectedRevision: unknown, draft: unknown): Promise<WriteReceipt> {
    if (!uuid(id) || typeof expectedRevision !== 'number' || !Number.isInteger(expectedRevision) || expectedRevision < 0 || expectedRevision > 2147483647) {
      throw new InternalServerErrorException('PROMOTIONS.WRITE.INPUT_INVALID');
    }
    if (expectedRevision === 2147483647) throw new InternalServerErrorException('PROMOTIONS.REVISION.EXHAUSTED');
    const candidate = validatePromotionDraft(id, expectedRevision, draft);
    const parameters = [id, expectedRevision, ...values(candidate), this.masterDatabase];
    await this.verify(transaction);
    const sql = `WITH changed AS (UPDATE public.superadmin_saas_promotions SET ${assignments}, revision=revision+1, updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND revision=$2 AND deleted_at IS NULL AND current_database()=$${fields.length + 3} AND current_setting('transaction_read_only',true)='off' RETURNING id, revision) SELECT id::text AS id, revision FROM changed`;
    return this.receipt(await this.runWrite(transaction, sql, parameters), id, expectedRevision + 1, true);
  }

  async softDelete(transaction: WriteTransaction, id: unknown, expectedRevision: unknown): Promise<WriteReceipt> {
    if (!uuid(id) || typeof expectedRevision !== 'number' || !Number.isInteger(expectedRevision) || expectedRevision < 0 || expectedRevision > 2147483647) {
      throw new InternalServerErrorException('PROMOTIONS.WRITE.INPUT_INVALID');
    }
    if (expectedRevision === 2147483647) throw new InternalServerErrorException('PROMOTIONS.REVISION.EXHAUSTED');
    await this.verify(transaction);
    const sql = "WITH deleted AS (UPDATE public.superadmin_saas_promotions SET active=false, deleted_at=CURRENT_TIMESTAMP, revision=revision+1, updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND revision=$2 AND deleted_at IS NULL AND current_database()=$3 AND current_setting('transaction_read_only',true)='off' RETURNING id, revision) SELECT id::text AS id, revision FROM deleted";
    return this.receipt(await transaction.query(sql, [id, expectedRevision, this.masterDatabase]), id, expectedRevision + 1, true);
  }
}
