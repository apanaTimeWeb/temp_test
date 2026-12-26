// RESPONSIBILITY: Generates cryptographically strong random temporary passwords for newly provisioned staff accounts.
// FLOW: AdminStaffDirectoryCreateManagerForm | useAdminStaffDirectory -> generateAdminStaffPassword

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '@#$%&*!';
const ALL_CHARS = `${UPPER}${LOWER}${DIGITS}${SYMBOLS}`;

function secureRandomIndex(max: number): number {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    throw new Error('Secure random generator is unavailable in this environment');
  }
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let value = limit;
  while (value >= limit) {
    cryptoObj.getRandomValues(buf);
    value = buf[0] ?? limit;
  }
  return value % max;
}

/** Produces a 16-character unbiased CSPRNG temporary password containing upper, lower, digit, and symbol classes. */
export function generateAdminStaffPassword(length = 16): string {
  const size = Math.max(12, length);
  const chars = [
    UPPER[secureRandomIndex(UPPER.length)]!,
    LOWER[secureRandomIndex(LOWER.length)]!,
    DIGITS[secureRandomIndex(DIGITS.length)]!,
    SYMBOLS[secureRandomIndex(SYMBOLS.length)]!,
  ];
  while (chars.length < size) {
    chars.push(ALL_CHARS[secureRandomIndex(ALL_CHARS.length)]!);
  }
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = secureRandomIndex(i + 1);
    const tmp = chars[i]!;
    chars[i] = chars[j]!;
    chars[j] = tmp;
  }
  return chars.join('');
}
