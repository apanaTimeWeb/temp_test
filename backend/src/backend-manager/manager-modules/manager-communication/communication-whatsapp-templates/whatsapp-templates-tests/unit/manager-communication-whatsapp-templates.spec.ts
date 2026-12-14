// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-communication-whatsapp-templates (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-tests/fixtures/manager-communication-whatsapp-templates-8states.fixture.js';
import { createManagerCommunicationWhatsappTemplatesHarness } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-tests/harness/manager-communication-whatsapp-templates.harness.js';
import { mapManagerCommunicationWhatsappTemplatesListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates-rag.mapper.js';
import {
  ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException,
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

describe('ManagerCommunicationWhatsappTemplates unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerCommunicationWhatsappTemplatesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerCommunicationWhatsappTemplatesListToRag(MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-communication-whatsapp-templates');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerCommunicationWhatsappTemplatesValidationException('Invalid libraryId');
    const dbErr = new ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, SQL pagination, ?format=rag wiring, bearer auth, and ParseUUIDPipe', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'whatsapp-templates-services/manager-communication-whatsapp-templates.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.ts'),
      'utf8',
    );
    const ctrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'whatsapp-templates-controllers/manager-communication-whatsapp-templates.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(ctrlSrc, /format\s*===\s*'rag'/);
    assert.match(ctrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(ctrlSrc, /ParseUUIDPipe/);
  });
});
