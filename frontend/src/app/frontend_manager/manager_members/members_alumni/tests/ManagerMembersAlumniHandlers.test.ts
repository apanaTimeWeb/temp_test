import {
  createManagerAlumniRecord,
  deleteManagerAlumniRecord,
  fetchManagerAlumniActiveMembers,
  fetchManagerAlumniRecords,
} from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import { createManagerMembersAlumniHandlers } from '@/app/frontend_manager/manager_members/members_alumni/mocks/manager_members_alumni_handlers/ManagerMembersAlumniHandlers';
import { sanitizeManagerAlumniCsvCell } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniCsv';
import {
  formatAlumniLocalIsoDate,
  resolveAlumniErrorKey,
} from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniFormatting';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

describe('ManagerMembersAlumni MSW handlers and CSV safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves populated and empty alumni lists and active members', async () => {
    server.use(...createManagerMembersAlumniHandlers('populated'));
    const popRes = await fetchManagerAlumniRecords();
    expect(popRes.success).toBe(true);
    if (popRes.success && Array.isArray(popRes.data)) expect(popRes.data).toHaveLength(1);

    const membersRes = await fetchManagerAlumniActiveMembers();
    expect(membersRes.success).toBe(true);
    if (membersRes.success && Array.isArray(membersRes.data)) expect(membersRes.data).toHaveLength(1);

    server.use(...createManagerMembersAlumniHandlers('empty'));
    const emptyRes = await fetchManagerAlumniRecords();
    expect(emptyRes.success).toBe(true);
    if (emptyRes.success && Array.isArray(emptyRes.data)) expect(emptyRes.data).toEqual([]);
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerMembersAlumniHandlers('serverError'));
    await expect(fetchManagerAlumniRecords()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerMembersAlumniHandlers('unauthorized'));
    await expect(fetchManagerAlumniRecords()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerMembersAlumniHandlers('timeout'));
    await expect(fetchManagerAlumniRecords()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('forwards caller Idempotency-Key on POST create and DELETE remove mutations', async () => {
    const receivedKeys: string[] = [];
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST' || request.method === 'DELETE') {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
      }
    };
    server.events.on('request:start', onRequest);
    try {
      server.use(...createManagerMembersAlumniHandlers('populated'));

      const createRes = await createManagerAlumniRecord(
        {
          memberId: '11111111-1111-4111-8111-111111111111',
          leftDate: '2026-03-15',
          duration: '12 Months',
          exam: 'UPSC CSE',
          currentStatus: 'Cleared Exam',
        },
        '11111111-1111-4111-8111-111111111112',
      );
      expect(createRes.success).toBe(true);

      const deleteRes = await deleteManagerAlumniRecord(
        '11111111-1111-4111-8111-111111111113',
        '11111111-1111-4111-8111-111111111114',
      );
      expect(deleteRes.success).toBe(true);

      expect(Array.from(new Set(receivedKeys))).toEqual([
        '11111111-1111-4111-8111-111111111112',
        '11111111-1111-4111-8111-111111111114',
      ]);
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });

  it('neutralizes CSV formula prefixes including CR, TAB, LF, and BOM', () => {
    expect(sanitizeManagerAlumniCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(sanitizeManagerAlumniCsvCell('\t+CMD')).toBe('"\'\t+CMD"');
    expect(sanitizeManagerAlumniCsvCell('\n-2+3')).toBe('"\'\n-2+3"');
    expect(sanitizeManagerAlumniCsvCell('\uFEFF@SUM(A1)')).toBe('"\'\uFEFF@SUM(A1)"');
  });

  it('formats local ISO dates and maps backend status/error codes to localized keys', () => {
    expect(formatAlumniLocalIsoDate(new Date(2026, 11, 21, 0, 30))).toBe('2026-12-21');
    expect(resolveAlumniErrorKey(401, undefined, 'LOAD_FAILED')).toBe('UNAUTHORIZED');
    expect(resolveAlumniErrorKey(403, 'MANAGER.ALUMNI.FORBIDDEN', 'CREATE_FAILED')).toBe('FORBIDDEN');
    expect(resolveAlumniErrorKey(404, 'MANAGER.ALUMNI.NOT_FOUND', 'DELETE_FAILED')).toBe('NOT_FOUND');
    expect(resolveAlumniErrorKey(409, 'MANAGER.ALUMNI.CONFLICT', 'CREATE_FAILED')).toBe('CONFLICT');
    expect(resolveAlumniErrorKey(429, undefined, 'LOAD_FAILED')).toBe('RATE_LIMITED');
    expect(resolveAlumniErrorKey(503, 'MANAGER.ALUMNI.DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolveAlumniErrorKey(400, 'MANAGER.ALUMNI.VALIDATION_FAILED', 'CREATE_FAILED')).toBe('CREATE_FAILED');
  });
});
