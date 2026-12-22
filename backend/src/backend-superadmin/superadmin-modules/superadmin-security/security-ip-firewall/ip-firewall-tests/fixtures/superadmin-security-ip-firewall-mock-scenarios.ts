// RESPONSIBILITY: Standard 8-state mock scenario catalog for security-ip-firewall (Rule 20/Gate 9).
// FLOW: unit tests -> SUPERADMIN_SECURITY_IP_FIREWALL_MOCK_SCENARIOS

export const SUPERADMIN_SECURITY_IP_FIREWALL_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: Object.freeze({
    statusCode: 200,
    total: 1,
    items: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        cidr: '192.168.1.0/24',
        action: 'ALLOW' as const,
        reason: 'HQ VPN',
        createdAt: '2026-06-01T00:00:00.000Z',
      },
    ],
  }),
  EMPTY: Object.freeze({ statusCode: 200, total: 0, items: [] }),
  UNAUTHORIZED: Object.freeze({ statusCode: 401, errorCode: 'AUTH.TOKEN.INVALID' }),
  FORBIDDEN: Object.freeze({ statusCode: 403, errorCode: 'SECURITY.IP_FIREWALL.FORBIDDEN' }),
  NOT_FOUND: Object.freeze({ statusCode: 404, errorCode: 'SECURITY.IP_FIREWALL.RULE_NOT_FOUND' }),
  VALIDATION_ERROR: Object.freeze({ statusCode: 400, errorCode: 'SECURITY.IP_FIREWALL.VALIDATION_FAILED' }),
  SERVER_500: Object.freeze({ statusCode: 500, errorCode: 'SECURITY.IP_FIREWALL.QUERY_FAILED' }),
  TIMEOUT: Object.freeze({ statusCode: 504, errorCode: 'SYSTEM.REQUEST.TIMEOUT' }),
});
