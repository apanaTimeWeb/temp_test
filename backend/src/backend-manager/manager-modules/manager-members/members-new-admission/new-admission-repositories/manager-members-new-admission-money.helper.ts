// RESPONSIBILITY: Safe decimal-string rupee-to-minor-unit BigInt conversion (zero float * 100 drift).
// FLOW: lock.helper -> parseRupeeToMinorBigInt -> BIGINT minor units

export function parseRupeeToMinorBigInt(raw: unknown): bigint {
  if (raw === null || raw === undefined) return 0n;
  const cleaned = String(raw).replaceAll(',', '').trim();
  if (!cleaned || cleaned.startsWith('-')) return 0n;
  const match = /^(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(cleaned);
  if (!match) return 0n;
  let intPart = match[1];
  let fracPart = match[2] ?? '';
  const exp = match[3] ? Number.parseInt(match[3], 10) : 0;
  if (!Number.isFinite(exp) || Math.abs(exp) > 12) return 0n;
  if (exp > 0) {
    const shift = Math.min(exp, fracPart.length);
    intPart += fracPart.slice(0, shift);
    fracPart = fracPart.slice(shift);
    if (exp > shift) intPart += '0'.repeat(exp - shift);
  } else if (exp < 0) {
    const shift = -exp;
    if (shift >= intPart.length) {
      fracPart = `${'0'.repeat(shift - intPart.length)}${intPart}${fracPart}`;
      intPart = '0';
    } else {
      fracPart = `${intPart.slice(-shift)}${fracPart}`;
      intPart = intPart.slice(0, -shift);
    }
  }
  const padded = `${fracPart}000`;
  const minor = BigInt(intPart) * 100n + BigInt(padded.slice(0, 2));
  return Number.parseInt(padded[2], 10) >= 5 ? minor + 1n : minor;
}
