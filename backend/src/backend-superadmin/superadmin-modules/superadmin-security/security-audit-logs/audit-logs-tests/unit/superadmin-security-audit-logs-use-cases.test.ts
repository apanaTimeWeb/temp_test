// RESPONSIBILITY: Behavioral unit tests for superadmin-security-audit-logs.

import 'reflect-metadata';

import assert from 'node:assert/strict';
import test from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { SuperadminSecurityAuditLogsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';
import { mapSecurityAuditLogsResponse } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-mappers/superadmin-security-audit-logs-response.mapper.js';
import {
  SuperadminSecurityAuditLogsRepository,
  mapAuditLogsPgError,
  type SecurityAuditLogFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-repositories/superadmin-security-audit-logs.repository.js';
import {
  SuperadminSecurityAuditLogsService,
  type SecurityAuditLogsRepositoryPort,
  type SecurityAuditLogRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-tests/fixtures/superadmin-security-audit-logs-mock-scenarios.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.audit_logs.view'],
} as const;

function createRepoDouble(records: readonly SecurityAuditLogRecord[]): SecurityAuditLogsRepositoryPort {
  return {
    async findByFilterAsync(filter: SecurityAuditLogFilter = {}) {
      const page = Math.max(1, filter.page ?? 1);
      const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
      const offset = (page - 1) * limit;
      const filtered = records.filter((item) => {
        if (filter.operation && !item.operation.toLowerCase().includes(filter.operation.toLowerCase())) {
          return false;
        }
        if (filter.actorId && !item.actorId.toLowerCase().includes(filter.actorId.toLowerCase())) {
          return false;
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        total,
        items: filtered.slice(offset, offset + limit),
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    },
  };
}

test('security-audit-logs returns JSON and RAG logs with filtering, pagination, and meta', async () => {
  const service = new SuperadminSecurityAuditLogsService(
    createRepoDouble([
      {
        id: 'log-1',
        actorId: 'superadmin-1',
        operation: 'SECURITY.MFA.UPDATED',
        resourceType: 'MFA_POLICY',
        resourceId: 'global',
        occurredAt: '2026-06-01T00:00:00.000Z',
      },
      {
        id: 'log-2',
        actorId: 'superadmin-2',
        operation: 'SECURITY.IP_FIREWALL.UPDATED',
        resourceType: 'IP_RULE',
        resourceId: 'rule-1',
        occurredAt: '2026-06-02T00:00:00.000Z',
      },
    ]),
  );

  const rag = await service.list(SUPERADMIN_ACTOR, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /SECURITY\\\.MFA\\\.UPDATED/);

  const filtered = await service.list(SUPERADMIN_ACTOR, {
    operation: 'IP_FIREWALL',
    page: 1,
    limit: 10,
  });
  assert.ok('items' in filtered);
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0].id, 'log-2');
  assert.equal(filtered.meta?.totalPages, 1);
  assert.equal(filtered.meta?.hasNextPage, false);
});

test('security-audit-logs fails closed when DataSource is uninitialized', async () => {
  const service = new SuperadminSecurityAuditLogsService();
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-audit-logs rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityAuditLogsService(createRepoDouble([]));

  await assert.rejects(
    () =>
      service.list({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('repository enforces page <= 10000, maps PG errors, RAG sanitizes newlines, and class-validator DTO works', async () => {
  const repo = new SuperadminSecurityAuditLogsRepository({ isInitialized: true, async query() { return []; } } as never);
  await assert.rejects(() => repo.findByFilterAsync({ page: 10001 }), /between 1 and 10000/i);

  assert.equal(mapAuditLogsPgError({ code: '22P02' }).getStatus(), HttpStatus.BAD_REQUEST);
  assert.equal(mapAuditLogsPgError({ driverError: { code: '22P02' } }).getStatus(), HttpStatus.BAD_REQUEST);
  assert.equal(mapAuditLogsPgError(new Error('raw')).getStatus(), HttpStatus.INTERNAL_SERVER_ERROR);

  const injected = mapSecurityAuditLogsResponse(
    [
      {
        id: '1',
        actorId: 'bad\n# injected',
        operation: 'OP',
        resourceType: 'T',
        resourceId: 'R',
        occurredAt: '2026-06-01T00:00:00.000Z',
      },
    ],
    'rag',
  );
  assert.ok('document' in injected);
  assert.doesNotMatch(injected.document, /\n# injected/);

  const badDto = plainToInstance(SuperadminSecurityAuditLogsQueryDto, { format: 'xml' });
  assert.ok(validateSync(badDto).length > 0);
  const okDto = plainToInstance(SuperadminSecurityAuditLogsQueryDto, { format: 'rag', page: '1', limit: '20' });
  assert.equal(validateSync(okDto).length, 0);

  assert.deepEqual(Object.keys(SUPERADMIN_SECURITY_AUDIT_LOGS_MOCK_SCENARIOS).sort(), [
    'ACTIVE',
    'EMPTY',
    'FORBIDDEN',
    'NOT_FOUND',
    'SERVER_500',
    'TIMEOUT',
    'UNAUTHORIZED',
    'VALIDATION_ERROR',
  ]);
});
