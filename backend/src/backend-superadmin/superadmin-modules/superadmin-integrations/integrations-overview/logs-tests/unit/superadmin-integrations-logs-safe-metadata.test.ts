// RESPONSIBILITY: Superadmin module artifact for superadmin-integrations-logs-safe-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { HttpStatus } from '@nestjs/common';

import { projectDiagnosticMetadata as project } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-domain/superadmin-integrations-logs-safe-metadata.domain.js';

const row={id:'00000000-0000-4000-8000-000000000001',providerId:null,requestId:'00000000-0000-4000-8000-000000000002',occurredAt:'2026-12-06T00:00:00.000Z',direction:'outbound',method:'POST',statusCode:HttpStatus.OK,latencyMs:15};
test('projects only the allowlisted metadata fields',()=>{const result=project({...row,requestPayload:'secret',responsePayload:'secret',headers:{authorization:'secret'},endpoint:'secret',routeTemplate:'secret'});assert.deepEqual(result,row);assert.ok(Object.isFrozen(result));});
test('does not invoke accessors for unselected fields',()=>{let invoked=false;const v={...row};Object.defineProperty(v,'responsePayload',{get(){invoked=true;throw Error('secret');}});assert.deepEqual(project(v),row);assert.equal(invoked,false);});
test('rejects invalid or accessor-backed selected fields',()=>{let invoked=false;const v={...row};Object.defineProperty(v,'id',{get(){invoked=true;return row.id;}});for(const x of [null,{},v,{...row,id:'fake'},{...row,occurredAt:'2026-02-30T00:00:00.000Z'},{...row,method:'TRACE'},{...row,direction:'unknown'},{...row,statusCode:99},{...row,statusCode:'200'},{...row,latencyMs:-1},{...row,latencyMs:2147483648}])assert.throws(()=>project(x),/DIAGNOSTIC_/);assert.equal(invoked,false);});
test('preserves absent status and latency rather than fabricating successful outcomes',()=>{assert.deepEqual(project({...row,statusCode:null,latencyMs:null}),{...row,statusCode:null,latencyMs:null});});
