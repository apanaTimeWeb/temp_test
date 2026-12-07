// RESPONSIBILITY: Owner-local, offline source regression. No sibling imports or host files needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const cases=[
  {
    "table": "superadmin_saas_promotions",
    "entity": "../../promotions-repositories/superadmin-plans-promotions-promotion.entity.ts",
    "migration": "../../promotions-migrations/1796476200002-SuperadminPlansPromotions-CreatePromotions.ts",
    "className": "SuperadminPlansPromotionsPromotionEntity",
    "constraints": [
      "CHK_superadmin_saas_promotions_code",
      "CHK_superadmin_saas_promotions_discount",
      "CHK_superadmin_saas_promotions_max_uses",
      "CHK_superadmin_saas_promotions_revision",
      "CHK_superadmin_saas_promotions_retire",
      "UQ_superadmin_saas_promotions_code",
      "IDX_superadmin_saas_promotions_expires_at",
      "IDX_superadmin_saas_promotions_active"
    ],
    "columns": [
      "id",
      "created_at",
      "updated_at",
      "deleted_at",
      "code",
      "description",
      "active",
      "discount_kind",
      "discount_amount_minor",
      "currency",
      "discount_percent",
      "expires_at",
      "max_uses",
      "revision"
    ],
    "foreignKeys": []
  }
];
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('canonical owner class, table, and migration safety',()=>{
 for(const c of cases){
   const e=read(c.entity),m=read(c.migration);
   assert.ok(e.includes("export class "+c.className+" extends "),c.className);
   assert.ok(e.includes("@Entity('"+c.table+"')")||e.includes('@Entity("'+c.table+'")'),c.table);
   assert.ok(m.includes('isTransactionActive')&&m.includes('Refusing to drop nonempty '+c.table));
   assert.ok(!/import[^\n]*superadmin-modules\//.test(e),'no direct sibling imports');
   assert.ok(e.split('\n').length<=150);
 }
});
test('declared physical schema agrees with entity and migration',()=>{
 for(const c of cases){
   const e=read(c.entity),m=read(c.migration);
   for(const n of c.constraints){assert.ok(e.includes(n),n);assert.ok(m.includes(n),n);assert.ok(Buffer.byteLength(n)<=63,n);}
   for(const col of c.columns)assert.ok(m.includes(JSON.stringify('"'+col+'"').slice(1,-1)+' '),col);
   for(const fk of c.foreignKeys){assert.ok(e.includes('foreignKeyConstraintName')&&m.includes('ON DELETE RESTRICT'),fk);}
 }
});
