// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-communication-whatsapp-templates (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-tests/fixtures/manager-communication-whatsapp-templates-8states.fixture.js';
import { createManagerCommunicationWhatsappTemplatesHarness } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-tests/harness/manager-communication-whatsapp-templates.harness.js';
import { mapManagerCommunicationWhatsappTemplatesListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates-rag.mapper.js';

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

});
