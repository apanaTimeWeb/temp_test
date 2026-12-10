// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-whatsapp-logs (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-tests/fixtures/admin-communication-whatsapp-logs-8states.fixture.js';
import { createAdminCommunicationWhatsappLogsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-tests/harness/admin-communication-whatsapp-logs.harness.js';
import { mapAdminCommunicationWhatsappLogsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs-rag.mapper.js';

describe('AdminCommunicationWhatsappLogs unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationWhatsappLogsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationWhatsappLogsListToRag(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-whatsapp-logs');
    assert.equal('email' in rag[0].metadata, false);
  });

});
