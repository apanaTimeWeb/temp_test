import {
  exportManagerMembersDirectoryReport,
  fetchManagerMemberById,
  fetchManagerMembersDirectory,
  fetchManagerMembersDirectoryEditOptions,
  graduateManagerMember,
  updateManagerMemberProfile,
  updateManagerMemberStatus,
} from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { createManagerMembersDirectoryHandlers } from '@/app/frontend_manager/manager_members/members_directory/mocks/manager_members_directory_handlers/ManagerMembersDirectoryHandlers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

describe('ManagerMembersDirectory MSW handlers', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves populated and empty lists, detail, edit options, and CSV export', async () => {
    server.use(...createManagerMembersDirectoryHandlers('populated'));
    const listRes = await fetchManagerMembersDirectory();
    expect(listRes.success).toBe(true);

    const detailRes = await fetchManagerMemberById('11111111-1111-4111-8111-111111111111');
    expect(detailRes.success).toBe(true);

    const optsRes = await fetchManagerMembersDirectoryEditOptions();
    expect(optsRes.success).toBe(true);
    if (optsRes.success) expect(optsRes.data.plans).toHaveLength(1);

    const csvRes = await exportManagerMembersDirectoryReport();
    expect(csvRes.success).toBe(true);
    if (csvRes.success) expect(csvRes.data.filename).toBe('manager_members_directory.csv');

    server.use(...createManagerMembersDirectoryHandlers('empty'));
    const emptyRes = await fetchManagerMembersDirectory();
    expect(emptyRes.success).toBe(true);
    if (emptyRes.success && Array.isArray(emptyRes.data)) expect(emptyRes.data).toEqual([]);
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerMembersDirectoryHandlers('serverError'));
    await expect(fetchManagerMembersDirectory()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerMembersDirectoryHandlers('unauthorized'));
    await expect(fetchManagerMembersDirectory()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerMembersDirectoryHandlers('timeout'));
    await expect(fetchManagerMembersDirectory()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('forwards caller Idempotency-Key on profile, status, and graduate mutations', async () => {
    const receivedKeys: string[] = [];
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'PATCH' || request.method === 'POST') {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
      }
    };
    server.events.on('request:start', onRequest);
    try {
      server.use(...createManagerMembersDirectoryHandlers('populated'));

      const profileRes = await updateManagerMemberProfile(
        '11111111-1111-4111-8111-111111111111',
        { name: 'Updated Aarav', phone: '9876543210', email: '' },
        '11111111-1111-4111-8111-111111111112',
      );
      expect(profileRes.success).toBe(true);

      const statusRes = await updateManagerMemberStatus(
        '11111111-1111-4111-8111-111111111111',
        'ON_LEAVE',
        '11111111-1111-4111-8111-111111111113',
      );
      expect(statusRes.success).toBe(true);

      const gradRes = await graduateManagerMember(
        '11111111-1111-4111-8111-111111111111',
        { leftDate: '2026-12-19', duration: '12 Months', exam: 'UPSC', currentStatus: 'Cleared Exam', releaseSeat: true },
        '11111111-1111-4111-8111-111111111114',
      );
      expect(gradRes.success).toBe(true);

      expect(Array.from(new Set(receivedKeys))).toEqual([
        '11111111-1111-4111-8111-111111111112',
        '11111111-1111-4111-8111-111111111113',
        '11111111-1111-4111-8111-111111111114',
      ]);
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });
});
