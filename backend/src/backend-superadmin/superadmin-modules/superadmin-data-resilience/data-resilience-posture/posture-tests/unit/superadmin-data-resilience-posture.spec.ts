// RESPONSIBILITY: Behavioral unit tests for data-resilience-posture scenarios, service RBAC/quick-backup, fail-closed repository, and RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminDataResiliencePostureRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/data-resilience-posture-mappers/superadmin-data-resilience-posture-rag.mapper.js';
import { SuperadminDataResilienceInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import {
  type QuickBackupCommandRecord,
  SuperadminDataResilienceRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-repositories/superadmin-data-resilience.repository.js';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-services/superadmin-data-resilience.service.js';
import { dataResiliencePostureScenarios } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-tests/fixtures/superadmin-data-resilience-posture-mock-scenarios.js';

test('data-resilience-posture scenarios cover 8 states', () => {
  assert.equal(Object.keys(dataResiliencePostureScenarios).length, 8);
});

test('data-resilience-posture service queries posture, persists QUEUED quick-backup, and enforces RBAC', async () => {
  const saved: QuickBackupCommandRecord[] = [];
  const mockRepo = {
    getPostureAsync: async () => ({
      rpoMinutes: 10,
      rtoMinutes: 60,
      multiRegionReplicaHealthy: true,
      databaseBytes: 1048576,
      generatedAt: '2026-12-13T10:00:00.000Z',
    }),
    queueQuickBackupAsync: async (entry: QuickBackupCommandRecord) => {
      saved.push(entry);
      return entry;
    },
  } as unknown as SuperadminDataResilienceRepository;

  const service = new SuperadminDataResilienceService(mockRepo);
  const actor = {
    actorId: 'sa-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.data_resilience.view', 'superadmin.data_resilience.manage'],
  };

  const posture = await service.getPosture(actor);
  assert.equal(posture.rpoMinutes, 10);
  assert.equal(posture.databaseBytes, 1048576);

  const backup = await service.triggerQuickBackup(actor);
  assert.equal(backup.status, 'QUEUED');
  assert.equal(saved.length, 1);

  await assert.rejects(
    () => service.triggerQuickBackup({ actorId: 'sa-2', roleId: 'VIEWER', permissions: ['superadmin.data_resilience.view'] }),
    (err: unknown) => err instanceof Error && err.message.includes('DATA_RESILIENCE.FORBIDDEN'),
  );
});

test('data-resilience-posture repository fails closed when DataSource is uninitialized and projects PostgreSQL metrics', async () => {
  const uninitRepo = new SuperadminDataResilienceRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.getPostureAsync(), SuperadminDataResilienceInternalException);

  const repo = new SuperadminDataResilienceRepository({
    isInitialized: true,
    query: async (sql: string) => {
      if (sql.includes('pg_database_size')) return [{ bytes: '4096' }];
      return [{ minutes_since_last: '7' }];
    },
  } as unknown as DataSource);

  const posture = await repo.getPostureAsync();
  assert.equal(posture.databaseBytes, 4096);
  assert.equal(posture.rpoMinutes, 7);

  const doc = SuperadminDataResiliencePostureRagMapper.toRagDocument([
    posture as unknown as Record<string, unknown>,
  ]);
  assert.equal(doc.format, 'rag');
  assert.equal(doc.total, 1);
});
