// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, and module contract guards for manager-communication-notification-center (Rule 11, Gate 8-9).

import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/fixtures/manager-communication-notification-center-8states.fixture.js';
import { createManagerCommunicationNotificationCenterHarness } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/harness/manager-communication-notification-center.harness.js';
import { mapManagerCommunicationNotificationCenterListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center-rag.mapper.js';
import {
  ManagerCommunicationNotificationDatabaseUnavailableException,
  ManagerCommunicationNotificationValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center.repository.js';
import { ManagerCommunicationNotificationCenterService } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-services/manager-communication-notification-center.service.js';
import type { DataSource } from 'typeorm';

const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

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

  it('exposes typed validation and database-unavailable exceptions', () => {
    const valErr = new ManagerCommunicationNotificationValidationException('Invalid libraryId');
    const dbErr = new ManagerCommunicationNotificationDatabaseUnavailableException();
    assert.equal(valErr instanceof Error, true);
    assert.equal(dbErr instanceof Error, true);
  });

  it('enforces fail-closed tenant UUID guard, DataSource transaction, SQL pagination, and ?format=rag wiring', () => {
    const svcSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'notification-center-services/manager-communication-notification-center.service.ts'),
      'utf8',
    );
    const repoSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'notification-center-repositories/manager-communication-notification-center.repository.ts'),
      'utf8',
    );
    const queryCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'notification-center-controllers/manager-communication-notification-center-query.controller.ts'),
      'utf8',
    );
    const cmdCtrlSrc = fs.readFileSync(
      path.join(MODULE_ROOT, 'notification-center-controllers/manager-communication-notification-center-command.controller.ts'),
      'utf8',
    );

    assert.match(svcSrc, /UUID_RE\.test\(trimmed\)/);
    assert.match(svcSrc, /DatabaseUnavailableException/);
    assert.match(svcSrc, /ds\.transaction\(/);
    assert.match(repoSrc, /LIMIT\s+\$\$\{params\.length - 1\}::int\s+OFFSET\s+\$\$\{params\.length\}::int/);
    assert.match(repoSrc, /is_read = false/);
    assert.match(queryCtrlSrc, /format\s*===\s*'rag'/);
    assert.match(queryCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrlSrc, /ParseUUIDPipe/);
  });

  it('lists DB-backed quick templates from public.admin_whatsapp_templates', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const ds = {
      isInitialized: true,
      manager: {
        query: async (sql: string, params: unknown[] = []) => {
          queries.push({ sql, params });
          return [
            {
              id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
              templateKey: 'fee_due_reminder',
              title: 'Fee Due Reminder',
              category: 'Due reminder',
              icon: '💳',
              body: 'Your monthly library fee is due.',
              dispatchMode: 'AUTO_API_SINGLE',
            },
          ];
        },
      },
    } as unknown as DataSource;
    const service = new ManagerCommunicationNotificationCenterService(
      ds,
      new ManagerCommunicationNotificationCenterRepository(),
    );
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const result = await service.listQuickTemplates(libraryId);
    assert.equal(result.success, true);
    assert.equal(result.data.length, 1);
    assert.equal(result.data[0]?.title, 'Fee Due Reminder');
    assert.ok(queries.some((q) => q.sql.includes('FROM public.admin_whatsapp_templates')));
  });
});
