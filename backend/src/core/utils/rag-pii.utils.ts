// RESPONSIBILITY: Shared recursive PII & internal-ID scrubber for all `?format=rag` mappers (U00-B14, Rules 114-117).
// FLOW: *-rag.mapper.ts -> scrubRagPayload() -> clean RAG metadata

export const CANONICAL_RAG_PII_KEYS: ReadonlySet<string> = new Set([
  'phone',
  'mobile',
  'studentPhone',
  'recipientPhone',
  'guardianPhone',
  'emergencyPhone',
  'emergencyContact',
  'parentPhone',
  'email',
  'studentEmail',
  'recipientEmail',
  'parentEmail',
  'address',
  'dob',
  'dateOfBirth',
  'aadhaar',
  'aadhar',
  'pan',
  'panNumber',
  'idProofNumber',
  'wifiPassword',
  'password',
  'secret',
  'secretKey',
  'secretRef',
  'token',
  'deviceToken',
  'pushToken',
  'fcmToken',
  'qrPayload',
  'ipAddress',
  'memberCode',
  'smartId',
  'libraryId',
  'branchId',
  'memberId',
  'studentId',
  'staffId',
  'userId',
  'actorId',
  'referrerMemberId',
  'referredMemberId',
  'seatNumber',
  'lockerNumber',
  'transactionUtr',
  'upiId',
  'bankAccount',
  'ifsc',
]);

const LOWER_PII_SET: ReadonlySet<string> = new Set(
  Array.from(CANONICAL_RAG_PII_KEYS, (k) => k.toLowerCase()),
);

export function isCanonicalRagPiiKey(key: string): boolean {
  return LOWER_PII_SET.has(key.trim().toLowerCase());
}

/** Recursively removes PII, credentials, and internal tenant/entity identifier keys from RAG metadata payloads. */
export function scrubRagPayload<T>(value: T, maxDepth = 6): T {
  if (maxDepth <= 0 || value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => scrubRagPayload(item, maxDepth - 1)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (isCanonicalRagPiiKey(key)) continue;
    out[key] = scrubRagPayload(val, maxDepth - 1);
  }
  return out as T;
}
