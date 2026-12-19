import { MANAGER_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import { managerComplaintsHandlers } from '@/app/frontend_manager/manager_communication/communication_complaints/mocks/manager_communication_complaints_handlers/ManagerCommunicationComplaintsHandlers';
import { managerComplaintsComplaintResponseListSchema } from '@/app/frontend_manager/manager_communication/communication_complaints/schemas/ManagerCommunicationComplaintsSchema';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer(...managerComplaintsHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('manager complaints isolated API handlers contract', () => {
  it('returns an ApiResponse envelope containing schema-valid complaints and an empty list', async () => {
    const populatedResponse = await fetch(`http://localhost${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}`);
    const emptyResponse = await fetch(`http://localhost${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}?__testMode=empty`);
    const populated = await populatedResponse.json();
    const empty = await emptyResponse.json();

    expect(populated.success).toBe(true);
    expect(populated.requestId).toEqual(expect.any(String));
    expect(managerComplaintsComplaintResponseListSchema.parse(populated.data)).toHaveLength(4);
    expect(empty.success).toBe(true);
    expect(managerComplaintsComplaintResponseListSchema.parse(empty.data)).toEqual([]);
  });

  it('returns canonical failure envelopes for 503 and 401 and rejects unknown statuses', async () => {
    const errRes = await fetch(`http://localhost${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}?__testMode=error`);
    const errBody = await errRes.json();
    expect(errRes.status).toBe(503);
    expect(errBody).toMatchObject({ success: false, data: null, errorCode: 'SYNTHETIC_TEST_ERROR', statusCode: 503 });

    const unauthRes = await fetch(
      `http://localhost${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}?__testMode=unauthorized`,
    );
    const unauthBody = await unauthRes.json();
    expect(unauthRes.status).toBe(401);
    expect(unauthBody).toMatchObject({ success: false, data: null, errorCode: 'UNAUTHORIZED', statusCode: 401 });

    expect(
      managerComplaintsComplaintResponseListSchema.safeParse([
        { id: 'x', subject: 's', description: 'd', createdAt: '2026-01-01', status: 'unknown' },
      ]).success,
    ).toBe(false);
  });

  it('handles member-options, POST create, and PATCH status routes', async () => {
    const membersRes = await fetch(`http://localhost${MANAGER_COMMUNICATION_COMPLAINTS_API.MEMBERS_DIRECTORY}`);
    const membersBody = await membersRes.json();
    expect(membersRes.status).toBe(200);
    expect(membersBody.success).toBe(true);

    const createRes = await fetch(`http://localhost${MANAGER_COMMUNICATION_COMPLAINTS_API.CREATE}`, { method: 'POST' });
    expect(createRes.status).toBe(201);

    const patchRes = await fetch(`http://localhost${MANAGER_COMMUNICATION_COMPLAINTS_API.UPDATE_STATUS('cmp-1')}`, {
      method: 'PATCH',
    });
    expect(patchRes.status).toBe(200);
  });
});
