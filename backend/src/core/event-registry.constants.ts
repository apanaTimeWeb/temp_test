// RESPONSIBILITY: The sole host event registry; no implicit or runtime registration.
// No approved event names were verified in the active Plans contracts. Fail closed until frozen.
import { invariant } from './database/database-policy.ts';
export const EVENT_REGISTRY: Readonly<Record<string, readonly number[]>> = Object.freeze(Object.create(null));
export function isCanonicalEventName(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}$/.test(value);
}
export function assertRegisteredEvent(name: unknown, schemaVersion: unknown): asserts name is string {
  invariant(isCanonicalEventName(name) && typeof schemaVersion === 'number' && Number.isInteger(schemaVersion) && schemaVersion > 0 && schemaVersion <= 2147483647, 'EVENT.CONTRACT.INVALID');
  invariant(Object.hasOwn(EVENT_REGISTRY, name) && EVENT_REGISTRY[name].includes(schemaVersion), 'EVENT.CONTRACT.NOT_REGISTERED');
}
