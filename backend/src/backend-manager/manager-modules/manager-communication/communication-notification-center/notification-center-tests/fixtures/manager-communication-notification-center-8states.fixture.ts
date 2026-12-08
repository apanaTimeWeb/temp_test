// RESPONSIBILITY: 8-state canonical test fixture for manager-communication-notification-center (Gate 9).
export const MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES = Object.freeze({
  empty: { items: [], total: 0, page: 1, limit: 25 },
  populated: { items: [{ id: '00000000-0000-4000-8000-000000000001', name: 'manager-communication-notification-center sample', email: 'pii@example.com' }], total: 1, page: 1, limit: 25 },
  filtered: { items: [{ id: '00000000-0000-4000-8000-000000000002', status: 'ACTIVE' }], total: 1, page: 1, limit: 25 },
  paginated: { items: [], total: 50, page: 2, limit: 25 },
  unauthorized: { statusCode: 401, code: 'AUTH.TOKEN.MISSING' },
  notFound: { statusCode: 404, code: 'RESOURCE.NOT_FOUND' },
  conflict: { statusCode: 409, code: 'RESOURCE.CONFLICT' },
  ragProjection: { format: 'rag', expectedSource: 'manager-communication-notification-center' },
});
