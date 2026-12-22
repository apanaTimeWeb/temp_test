// RESPONSIBILITY: Project only explicitly reviewed, non-sensitive scalar audit fields.
// Owner-supplied policy is trusted configuration, never request payload or authorization.
import { invariant } from '@/core/database/database-policy.js';
export type AuditScalar = null | boolean | number | string;
export type AuditFieldRule = 'boolean' | 'int32' | 'uint63' | readonly string[];
export type AuditProjectionPolicy = Readonly<Record<string, AuditFieldRule>>;
const error = 'AUDIT.PROJECTION.INVALID';
const sensitive = /password|passwd|secret|token|credential|email|phone|mobile|address|government|aadhaar|aadhar|pan_number|ssn|passport|iban|api_?key|pin_?code|salt|card|cvv|account_number|session|cookie|authorization|private_key|otp|birth|name|document|biometric/i;
const safeKey = /^[a-z][a-zA-Z0-9_]{0,63}$/;
function plain(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}
function own(value: object, key: string): unknown {
  const d = Object.getOwnPropertyDescriptor(value, key);
  invariant(d && 'value' in d, error);
  return d.value;
}
export function compileAuditProjection(policy: AuditProjectionPolicy): (source: unknown) => Readonly<Record<string, AuditScalar>> | null {
  invariant(plain(policy), error);
  const keys = Reflect.ownKeys(policy);
  invariant(keys.length > 0 && keys.length <= 32, error);
  const rules = keys.map(key => {
    invariant(typeof key === 'string' && safeKey.test(key) && !sensitive.test(key) && key !== 'constructor' && key !== 'prototype', error);
    const rule = own(policy, key);
    if (rule === 'boolean' || rule === 'int32' || rule === 'uint63') return [key, rule] as const;
    invariant(Array.isArray(rule) && rule.length > 0 && rule.length <= 32, error);
    const allowed = Array.from({length:rule.length}, (_, i) => own(rule, String(i)));
    invariant(allowed.every(x => typeof x === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(x)), error);
    invariant(new Set(allowed).size === allowed.length, error);
    return [key, Object.freeze(allowed as string[])] as const;
  });
  return source => {
    if (source === null) return null;
    invariant(plain(source), error);
    const result: Record<string, AuditScalar> = Object.create(null);
    for (const [key, rule] of rules) {
      const value = own(source, key);
      if (value === null) { result[key] = null; continue; }
      if (rule === 'boolean') invariant(typeof value === 'boolean', error);
      else if (rule === 'int32') invariant(typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 2147483647, error);
      else if (rule === 'uint63') invariant(typeof value === 'string' && /^(0|[1-9][0-9]{0,18})$/.test(value) && BigInt(value) <= 9223372036854775807n, error);
      else invariant(typeof value === 'string' && rule.includes(value), error);
      result[key] = value as AuditScalar;
    }
    return Object.freeze(result);
  };
}
