// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-communication-complaints (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/fixtures/manager-communication-complaints-8states.fixture.js';
import { createManagerCommunicationComplaintsHarness } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/harness/manager-communication-complaints.harness.js';
import { mapManagerCommunicationComplaintsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-mappers/manager-communication-complaints-rag.mapper.js';
import {
  ManagerCommunicationComplaintsDatabaseUnavailableException,
  ManagerCommunicationComplaintsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-exceptions/manager-communication-complaints.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerCommunicationComplaints unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerCommunicationComplaintsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerCommunicationComplaintsListToRag(MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-communication-complaints');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerCommunicationComplaintsValidationException('Invalid libraryId');
    const dbErr = new ManagerCommunicationComplaintsDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant join, anonymous phone masking, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'complaints-services/manager-communication-complaints.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'complaints-repositories/manager-communication-complaints.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'complaints-controllers/manager-communication-complaints-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'complaints-controllers/manager-communication-complaints-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /m\.library_id\s*=\s*c\.library_id/);
    assert.match(repoSrc, /CASE WHEN c\.anonymous THEN NULL ELSE c\.student_phone END/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /ParseUUIDPipe/);
  });
});
