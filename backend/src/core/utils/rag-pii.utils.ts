// RESPONSIBILITY: Shared recursive PII & internal-ID scrubber for all `?format=rag` mappers (U00-B14, Rules 114-117).
// FLOW: *-rag.mapper.ts -> scrubRagPayload() / redactRagInlinePii() / sanitizeRagId() -> clean RAG metadata

export const CANONICAL_RAG_PII_KEYS: ReadonlySet<string> = new Set([
  'phone',
  'phone_number',
  'mobile',
  'mobile_number',
  'studentPhone',
  'student_phone',
  'recipientPhone',
  'recipient_phone',
  'guardianPhone',
  'guardian_phone',
  'emergencyPhone',
  'emergency_phone',
  'emergencyContact',
  'emergency_contact',
  'parentPhone',
  'parent_phone',
  'email',
  'contactEmail',
  'contact_email',
  'studentEmail',
  'student_email',
  'recipientEmail',
  'recipient_email',
  'parentEmail',
  'parent_email',
  'studentName',
  'student_name',
  'memberName',
  'member_name',
  'managerName',
  'manager_name',
  'ownerName',
  'owner_name',
  'actorName',
  'actor_name',
  'staffName',
  'staff_name',
  'fullName',
  'full_name',
  'address',
  'dob',
  'dateOfBirth',
  'birthDate',
  'birth_date',
  'aadhaar',
  'aadhar',
  'pan',
  'panNumber',
  'idProofNumber',
  'wifiPassword',
  'wifi_password',
  'password',
  'passwordHash',
  'password_hash',
  'secret',
  'secretKey',
  'secretRef',
  'token',
  'accessToken',
  'refreshToken',
  'apiKey',
  'deviceToken',
  'pushToken',
  'fcmToken',
  'licenseKey',
  'license_key',
  'qrPayload',
  'ipAddress',
  'ip_address',
  'memberCode',
  'member_code',
  'smartId',
  'smart_id',
  'libraryId',
  'library_id',
  'libraryName',
  'library_name',
  'tenantId',
  'tenant_id',
  'branch',
  'branchId',
  'branch_id',
  'branchName',
  'branch_name',
  'memberId',
  'member_id',
  'studentId',
  'student_id',
  'staffId',
  'staff_id',
  'userId',
  'user_id',
  'actorId',
  'actor_id',
  'referrerMemberId',
  'referredMemberId',
  'seatNumber',
  'lockerNumber',
  'transactionUtr',
  'upiId',
  'bankAccount',
  'bankAccountNumber',
  'ifsc',
  'ifscCode',
  'cardNumber',
  'csv',
  'csvContent',
  'rawCsv',
  'tsv',
]);

const LOWER_PII_SET: ReadonlySet<string> = new Set(
  Array.from(CANONICAL_RAG_PII_KEYS, (k) => k.toLowerCase()),
);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;
const RAG_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isCanonicalRagPiiKey(key: string): boolean {
  return LOWER_PII_SET.has(key.trim().toLowerCase());
}

/** Redacts inline emails and phone numbers while leaving ISO date/timestamp literals intact. */
export function redactRagInlinePii(text: string): string {
  if (ISO_DATE_ONLY_RE.test(text.trim())) return text;
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(?<!\d)(?:\+?\d[\d\s()]{7,}\d|\+\d{1,3}[-\s]?\d{3,5}[-\s]?\d{4,6}|\d{3}-\d{3}-\d{4})(?!\d)/g, '[REDACTED_PHONE]');
}

/** Replaces raw UUID document IDs with synthetic non-UUID IDs in RAG output. */
export function sanitizeRagId(rawId: unknown, fallback: string): string {
  if (typeof rawId !== 'string') return fallback;
  const trimmed = rawId.trim();
  if (!trimmed || RAG_UUID_RE.test(trimmed)) return fallback;
  return redactRagInlinePii(trimmed);
}

/** Recursively removes PII, credentials, and internal tenant/entity IDs and redacts inline emails/phones. */
export function scrubRagPayload<T>(value: T, maxDepth = 6, extraKeysLower?: ReadonlySet<string>): T {
  if (typeof value === 'string') {
    return redactRagInlinePii(value) as unknown as T;
  }
  if (maxDepth <= 0 || value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => scrubRagPayload(item, maxDepth - 1, extraKeysLower)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const lower = key.trim().toLowerCase();
    if (isCanonicalRagPiiKey(key) || (extraKeysLower && extraKeysLower.has(lower))) continue;
    out[key] = scrubRagPayload(val, maxDepth - 1, extraKeysLower);
  }
  return out as T;
}
