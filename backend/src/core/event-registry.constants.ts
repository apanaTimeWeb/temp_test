// RESPONSIBILITY: The sole host event registry; no implicit or runtime registration.
// Internal metadata producer contracts v1; no broadcast or notification delivery authority.
import { invariant } from '@/core/database/database-policy.js';
export const RESOURCE_CHANGE_EVENT_TYPES = Object.freeze(['PLANS.PRICING_PLAN.CREATED','PLANS.PRICING_PLAN.UPDATED','PLANS.PROMOTION.CREATED','PLANS.PROMOTION.UPDATED','COMMUNICATION.NOTICE.CREATED','COMMUNICATION.NOTICE.UPDATED','COMMUNICATION.NOTICE.DELETED','SUBSCRIPTIONS.SUBSCRIPTION.CREATED','SUBSCRIPTIONS.SUBSCRIPTION.UPDATED','LIBRARIES.LIBRARY.CREATED','LIBRARIES.LIBRARY.UPDATED','LIBRARIES.LIBRARY.DELETED','LIBRARIES.ONBOARDING.CREATED','LIBRARIES.ONBOARDING.UPDATED','IDENTITY.PROFILE.UPDATED','LIBRARIES.PROVISIONING.CREATED','LIBRARIES.PROVISIONING.UPDATED','IDENTITY.INVITATION.CREATED','IDENTITY.USER.CREATED','IDENTITY.USER.DELETED','AUTHORIZATION.ASSIGNMENT.CREATED'] as const);
export type ResourceChangeEventType = typeof RESOURCE_CHANGE_EVENT_TYPES[number];
export const EVENT_REGISTRY: Readonly<Record<string, readonly number[]>> = Object.freeze(Object.assign(Object.create(null),Object.fromEntries(RESOURCE_CHANGE_EVENT_TYPES.map(name=>[name,Object.freeze([1])]))));
export function isResourceChangeEvent(value:unknown):value is ResourceChangeEventType {
 return typeof value==='string' && RESOURCE_CHANGE_EVENT_TYPES.some(name=>name===value);
}
export function isCanonicalEventName(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}$/.test(value);
}
export function assertRegisteredEvent(name: unknown, schemaVersion: unknown): asserts name is string {
  invariant(isCanonicalEventName(name) && typeof schemaVersion === 'number' && Number.isInteger(schemaVersion) && schemaVersion > 0 && schemaVersion <= 2147483647, 'EVENT.CONTRACT.INVALID');
  invariant(Object.hasOwn(EVENT_REGISTRY, name) && EVENT_REGISTRY[name].includes(schemaVersion), 'EVENT.CONTRACT.NOT_REGISTERED');
}

export function isLibraryScopedResourceEvent(type:ResourceChangeEventType):boolean {return type.startsWith('SUBSCRIPTIONS.SUBSCRIPTION.')||type.startsWith('LIBRARIES.LIBRARY.')||type.startsWith('LIBRARIES.PROVISIONING.')||type==='IDENTITY.INVITATION.CREATED'||type==='AUTHORIZATION.ASSIGNMENT.CREATED';}
