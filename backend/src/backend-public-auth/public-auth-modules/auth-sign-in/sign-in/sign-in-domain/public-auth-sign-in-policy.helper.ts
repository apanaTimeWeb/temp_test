// RESPONSIBILITY: Pure helpers for tenant security policy enforcement (IPv4/IPv6 exact & CIDR allowlist check + email masking).
// FLOW: PublicAuthSignInService -> public-auth-sign-in-policy.helper.ts

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    value = (value << 8) + n;
  }
  return value >>> 0;
}

function ipv6ToBigInt(rawIp: string): bigint | null {
  const ip = rawIp.includes('%') ? rawIp.slice(0, rawIp.indexOf('%')) : rawIp;
  if (!ip || ip.includes(':::')) return null;
  const doubleColonParts = ip.split('::');
  if (doubleColonParts.length > 2) return null;

  const parseGroups = (segment: string): number[] | null => {
    if (!segment) return [];
    const tokens = segment.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      if (tok.includes('.')) {
        if (i !== tokens.length - 1) return null;
        const v4 = ipv4ToInt(tok);
        if (v4 === null) return null;
        out.push((v4 >>> 16) & 0xffff, v4 & 0xffff);
      } else {
        if (!/^[0-9a-f]{1,4}$/i.test(tok)) return null;
        out.push(Number.parseInt(tok, 16));
      }
    }
    return out;
  };

  const left = parseGroups(doubleColonParts[0] ?? '');
  const right = doubleColonParts.length === 2 ? parseGroups(doubleColonParts[1] ?? '') : [];
  if (!left || !right) return null;

  const missing = 8 - (left.length + right.length);
  if (doubleColonParts.length === 2 ? missing < 0 : missing !== 0) return null;
  const full = [...left, ...new Array<number>(Math.max(0, missing)).fill(0), ...right];
  if (full.length !== 8) return null;
  return full.reduce((acc, group) => (acc << 16n) | BigInt(group), 0n);
}

function normalizeIp(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.toLowerCase().startsWith('::ffff:') && ipv4ToInt(trimmed.slice(7)) !== null ? trimmed.slice(7) : trimmed;
}

function matchesAllowlistEntry(clientIp: string, entry: string): boolean {
  const ip = normalizeIp(clientIp);
  const rule = normalizeIp(entry);
  if (!rule) return false;
  if (!rule.includes('/')) {
    if (ip.toLowerCase() === rule.toLowerCase()) return true;
    const ip6 = ipv6ToBigInt(ip);
    const rule6 = ipv6ToBigInt(rule);
    return ip6 !== null && rule6 !== null && ip6 === rule6;
  }

  const slashIdx = rule.indexOf('/');
  const networkRaw = normalizeIp(rule.slice(0, slashIdx));
  const prefixRaw = rule.slice(slashIdx + 1);
  if (!networkRaw || !/^\d+$/.test(prefixRaw)) return false;
  const prefix = Number(prefixRaw);
  const ipInt = ipv4ToInt(ip);
  const netInt = ipv4ToInt(networkRaw);
  if (ipInt !== null && netInt !== null) {
    if (prefix < 0 || prefix > 32) return false;
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    return (ipInt & mask) === (netInt & mask);
  }
  const ipBig = ipv6ToBigInt(ip);
  const netBig = ipv6ToBigInt(networkRaw);
  if (ipBig === null || netBig === null || prefix < 0 || prefix > 128) return false;
  const mask = prefix === 0 ? 0n : ((1n << BigInt(prefix)) - 1n) << BigInt(128 - prefix);
  return (ipBig & mask) === (netBig & mask);
}

/** Checks whether clientIp matches a tenant's configured IP allowlist (empty allowlist allows all IPs). */
export function isIpAllowedByPolicy(clientIp: string | undefined, allowlist: readonly string[]): boolean {
  const clean = allowlist.map((entry) => entry.trim()).filter(Boolean);
  if (clean.length === 0) return true;
  if (!clientIp || !clientIp.trim()) return false;
  return clean.some((entry) => matchesAllowlistEntry(clientIp, entry));
}

/** Masks an email address before persisting to login attempt logs (`ra***@example.com`). */
export function maskAttemptedEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.indexOf('@');
  if (at <= 0) return '***';
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at);
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***${domain}`;
}
