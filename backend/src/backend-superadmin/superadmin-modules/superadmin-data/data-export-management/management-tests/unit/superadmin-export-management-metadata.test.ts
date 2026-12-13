// RESPONSIBILITY: Superadmin module artifact for superadmin-export-management-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {validateExportMetadata} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-domain/superadmin-export-management-metadata.domain.js';

const library='00000000-0000-4000-8000-000000000001',branch='00000000-0000-4000-8000-000000000002';
test('accepts exact scope and returns an independent immutable selection',()=>{
  const input=['catalogs','patrons'];const result=validateExportMetadata('BRANCH',library,branch,input);
  input.push('financials');assert.deepEqual(result,['catalogs','patrons']);assert.ok(Object.isFrozen(result));
  assert.deepEqual(validateExportMetadata('TENANT',library,null,['audit_logs']),['audit_logs']);
});
test('rejects invalid scope shape without authorizing export',()=>{
  for(const [scope,l,b] of [['TENANT',library,branch],['BRANCH',library,null],['OTHER',library,null],['TENANT','bad',null]])assert.throws(()=>validateExportMetadata(scope,l,b,['catalogs']),/SCOPE_INVALID/);
});
test('rejects unknown, duplicate, sparse and accessor selections',()=>{
  let called=false;const accessor=['catalogs'];Object.defineProperty(accessor,'0',{get(){called=true;return 'catalogs';}});
  for(const e of [[],['secret'],['catalogs','catalogs'],new Array(1),accessor])assert.throws(()=>validateExportMetadata('TENANT',library,null,e),/ENTITIES_INVALID/);
  assert.equal(called,false);
});
