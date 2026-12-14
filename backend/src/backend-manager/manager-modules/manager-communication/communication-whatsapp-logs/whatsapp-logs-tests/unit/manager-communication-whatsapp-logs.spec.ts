// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-communication-whatsapp-logs (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/fixtures/manager-communication-whatsapp-logs-8states.fixture.js';
import { createManagerCommunicationWhatsappLogsHarness } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/harness/manager-communication-whatsapp-logs.harness.js';
import { mapManagerCommunicationWhatsappLogsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs-rag.mapper.js';
import {
  ManagerCommunicationWhatsappLogsDatabaseUnavailableException,
  ManagerCommunicationWhatsappLogsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerCommunicationWhatsappLogs unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerCommunicationWhatsappLogsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerCommunicationWhatsappLogsListToRag(MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-communication-whatsapp-logs');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerCommunicationWhatsappLogsValidationException('Invalid libraryId');
    const dbErr = new ManagerCommunicationWhatsappLogsDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, tenant join, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'whatsapp-logs-services/manager-communication-whatsapp-logs.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'whatsapp-logs-controllers/manager-communication-whatsapp-logs-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'whatsapp-logs-controllers/manager-communication-whatsapp-logs-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /m\.library_id\s*=\s*w\.library_id/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /ParseUUIDPipe/);
  });
});
