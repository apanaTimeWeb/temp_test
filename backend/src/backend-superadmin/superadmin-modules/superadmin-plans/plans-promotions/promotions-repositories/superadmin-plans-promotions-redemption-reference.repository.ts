// RESPONSIBILITY: Owner-local authoritative reference evidence for Plans metadata lifecycle.
// FLOW: superadmin-plans-promotions-runtime.factory.ts -> SuperadminPlansPromotionsRedemptionReferenceRepository -> PostgreSQL (superadmin_plans_promotion_redemptions)

// Caller MUST hold the parent row FOR UPDATE; the foreign key serializes new references until commit.
// Conservative: all references count, including historical rows. Missing/unknown schema is not zero.

import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';

interface ReferenceTransaction {
 readonly queryRunner?:{readonly isTransactionActive:boolean}|null;
 query(sql:string,parameters?:unknown[]):Promise<unknown>;
}
/**
 * superadmin-plans-promotions-redemption-reference.repository implementation.
 */
export class SuperadminPlansPromotionsRedemptionReferenceRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'PROMOTIONS.REDEMPTION_REFERENCE.CONFIG_INVALID');}
 async hasAnyReference(tx:ReferenceTransaction,id:string):Promise<boolean>{
  invariant(uuid(id)&&tx.queryRunner?.isTransactionActive===true,'PROMOTIONS.REDEMPTION_REFERENCE.TRANSACTION_REQUIRED');
  const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only");
  invariant(tx.queryRunner?.isTransactionActive===true,'PROMOTIONS.REDEMPTION_REFERENCE.TRANSACTION_REQUIRED');
  invariant(Array.isArray(db)&&db.length===1&&db[0]?.name===this.masterDatabase&&db[0]?.read_only==='off','PROMOTIONS.REDEMPTION_REFERENCE.DATABASE_MISMATCH');
  const rows=await tx.query("SELECT EXISTS(SELECT 1 FROM public.superadmin_plans_promotion_redemptions WHERE promotion_id=$1::uuid) AS referenced",[id]);
  invariant(tx.queryRunner?.isTransactionActive===true,'PROMOTIONS.REDEMPTION_REFERENCE.TRANSACTION_REQUIRED');
  invariant(Array.isArray(rows)&&rows.length===1&&typeof rows[0]?.referenced==='boolean','PROMOTIONS.REDEMPTION_REFERENCE.EVIDENCE_INVALID');
  return rows[0].referenced;
 }
}
