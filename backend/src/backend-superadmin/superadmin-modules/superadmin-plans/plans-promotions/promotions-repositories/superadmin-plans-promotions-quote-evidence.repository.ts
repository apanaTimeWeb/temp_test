// RESPONSIBILITY: Read authoritative usage and database time after locking the promotion row.
// FLOW: SuperadminPlansPromotionsQuoteService -> SuperadminPlansPromotionsQuoteEvidenceRepository -> PostgreSQL (superadmin_plans_promotion_redemptions)

// Conditional redemption schema must exist. Missing or inaccessible data is never zero.

import {databaseName,invariant} from '@/core/database/database-policy.js';

import {own,uuid,type PromotionSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import {SuperadminPlansPromotionsWriteRepository,type WriteTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';

import type {QuoteEvidence} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-discount-quote.domain.js';

export interface LockedQuoteEvidence {readonly promotion:PromotionSnapshot;readonly evidence:QuoteEvidence}
/**
 * superadmin-plans-promotions-quote-evidence.repository implementation.
 */
export class SuperadminPlansPromotionsQuoteEvidenceRepository {
 private readonly promotions:SuperadminPlansPromotionsWriteRepository;
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'PROMOTIONS.QUOTE.DATABASE_INVALID');this.promotions=new SuperadminPlansPromotionsWriteRepository(masterDatabase);}
 async lockAndRead(tx:WriteTransaction,id:unknown,revision:unknown):Promise<Readonly<LockedQuoteEvidence>>{
  const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'PROMOTIONS.QUOTE.TRANSACTION_REQUIRED');active();
  invariant(uuid(id),'PROMOTIONS.QUOTE.INVALID');
  const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");active();
  const err='PROMOTIONS.QUOTE.DATABASE_MISMATCH';invariant(Array.isArray(db)&&db.length===1&&own(db[0],'name',err)===this.masterDatabase&&own(db[0],'read_only',err)==='off'&&own(db[0],'isolation',err)==='read committed',err);
  // READ COMMITTED obtains a fresh count after any competing parent lock holder commits.
  const promotion=await this.promotions.lockCurrent(tx,id,revision);active();
  const rows=await tx.query("SELECT count(*)::text AS used_count,clock_timestamp() AS evaluated_at FROM public.superadmin_plans_promotion_redemptions WHERE promotion_id=$1::uuid AND current_database()=$2",[id,this.masterDatabase]);active();
  const bad='PROMOTIONS.QUOTE.EVIDENCE_INVALID';invariant(Array.isArray(rows)&&rows.length===1,bad);
  const count=own(rows[0],'used_count',bad),instant=own(rows[0],'evaluated_at',bad);
  invariant(typeof count==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(count)&&BigInt(count)<=9223372036854775807n&&instant instanceof Date&&Number.isFinite(Date.prototype.getTime.call(instant)),bad);
  return Object.freeze({promotion,evidence:Object.freeze({usedCount:count,evaluatedAt:new Date(Date.prototype.getTime.call(instant))})});
 }
}
