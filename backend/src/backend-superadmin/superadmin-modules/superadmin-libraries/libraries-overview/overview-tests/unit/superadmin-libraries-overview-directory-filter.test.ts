// RESPONSIBILITY: Superadmin module artifact for superadmin-libraries-overview-directory-filter.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {normalizeLibraryDirectoryFilter as normalize,libraryStatuses} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-domain/superadmin-libraries-overview-directory-filter.domain.js';

test('defaults and normalized search are immutable',()=>{assert.deepEqual(normalize({}),{search:'',status:null});const f=normalize({search:' Main ',status:'ACTIVE'});assert.deepEqual(f,{search:'Main',status:'ACTIVE'});assert.ok(Object.isFrozen(f));});
test('all canonical statuses accepted',()=>{for(const status of libraryStatuses)assert.equal(normalize({status}).status,status);});
test('literal SQL metacharacters are preserved as data',()=>{const search="%' OR 1=1 --_";assert.equal(normalize({search}).search,search);});
test('invalid values and unsupported owner filters fail closed',()=>{for(const v of [null,[],{search:'x'.repeat(31)},{search:'\0'},{search:5},{status:'Active'},{status:'all'},{status:undefined},{plan:'Pro'},{owner:'X'},{[Symbol('x')]:1},Object.create({status:'ACTIVE'})])assert.throws(()=>normalize(v),/FILTER_INVALID/);});
test('accessors never invoked',()=>{let called=false;assert.throws(()=>normalize({get search(){called=true;return 'x';}}),/FILTER_INVALID/);assert.equal(called,false);});
