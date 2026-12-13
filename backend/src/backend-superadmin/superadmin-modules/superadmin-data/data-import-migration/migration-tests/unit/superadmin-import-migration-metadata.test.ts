// RESPONSIBILITY: Superadmin module artifact for superadmin-import-migration-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {validateImportCounts} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-domain/superadmin-import-migration-metadata.domain.js';

test('allows zero counts and overlapping duplicate counts',()=>{
  assert.doesNotThrow(()=>validateImportCounts(0,[0,0,0]));
  assert.doesNotThrow(()=>validateImportCounts(10,[8,2,3]));
});
test('rejects noninteger, negative, overflow and coerced totals',()=>{
  for(const total of [-1,1.5,2147483648,'10',NaN])assert.throws(()=>validateImportCounts(total,[]),/TOTAL_INVALID/);
});
test('rejects any invalid count independently',()=>{
  for(const count of [-1,11,1.5,'1',NaN])assert.throws(()=>validateImportCounts(10,[1,count]),/COUNT_INVALID/);
});
