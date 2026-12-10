// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-communication-notification-center (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/fixtures/manager-communication-notification-center-8states.fixture.js';
import { createManagerCommunicationNotificationCenterHarness } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/harness/manager-communication-notification-center.harness.js';
import { mapManagerCommunicationNotificationCenterListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center-rag.mapper.js';

describe('ManagerCommunicationNotificationCenter unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerCommunicationNotificationCenterHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerCommunicationNotificationCenterListToRag(MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-communication-notification-center');
    assert.equal('email' in rag[0].metadata, false);
  });

});
