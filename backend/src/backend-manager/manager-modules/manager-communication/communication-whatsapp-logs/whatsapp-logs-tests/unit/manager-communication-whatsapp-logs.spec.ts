// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-communication-whatsapp-logs (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/fixtures/manager-communication-whatsapp-logs-8states.fixture.js';
import { createManagerCommunicationWhatsappLogsHarness } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/harness/manager-communication-whatsapp-logs.harness.js';
import { mapManagerCommunicationWhatsappLogsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs-rag.mapper.js';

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

});
