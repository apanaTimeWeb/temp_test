// RESPONSIBILITY: Zero-dependency local RAG markdown mapper for manager-navigation/navigation-shell GET endpoints with PII scrubbing (Rule 117).
// FLOW: ManagerNavigationShellQueryController (?format=rag) -> manager-navigation-shell-rag.mapper -> text/markdown

import type {
  ManagerNavigationNotificationItem,
  ManagerNavigationProfileData,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-dto/manager-navigation-shell.dto.js';
import type { PortalEntitlementSnapshot } from '@/core/feature-governance/core-feature-entitlement.types.js';

function sanitizeText(value: string): string {
  return value
    .replace(/\r?\n/g, ' ')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(?:\+?\d[\d\s\-()]{7,}\d)/g, '[REDACTED_PHONE]')
    .trim();
}

/**
 * Formats header notifications as concise markdown bullets without internal UUIDs, branch names, or inline PII.
 * @param items - Scoped header notification items.
 * @returns Token-optimized markdown string.
 */
export function mapManagerNavigationNotificationsToRag(
  items: readonly ManagerNavigationNotificationItem[],
): string {
  if (items.length === 0) {
    return '# Manager Header Notifications\n\n- No notifications found in current scope.';
  }
  const lines = items.map(
    (item) =>
      `- [${item.isRead ? 'READ' : 'UNREAD'}] (${sanitizeText(item.priority).toUpperCase()} | ${sanitizeText(item.category)}) ${sanitizeText(item.title)}: ${sanitizeText(item.message)}`,
  );
  return ['# Manager Header Notifications', '', ...lines].join('\n');
}

/**
 * Formats manager header workspace summary as markdown while stripping PII (email, userId, tenantId, branchId).
 * @param profile - Authenticated manager header profile DTO.
 * @returns PII-redacted markdown summary.
 */
export function mapManagerNavigationProfileToRag(
  profile: ManagerNavigationProfileData,
): string {
  return [
    '# Manager Workspace Context',
    '',
    `- Library: ${sanitizeText(profile.libraryName) || '—'}`,
    `- Branch Scope: ${sanitizeText(profile.branchLabel) || '—'}`,
    '- Role: MANAGER',
  ].join('\n');
}

/**
 * Formats portal feature entitlement snapshot as concise markdown without internal tenant identifiers.
 * @param snapshot - Sanitized portal entitlement snapshot.
 * @returns Token-optimized markdown summary.
 */
export function mapManagerNavigationEntitlementsToRag(
  snapshot: Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>,
): string {
  return [
    '# Manager Portal Entitlements',
    '',
    `- Plan Tier: ${sanitizeText(snapshot.planTier)}`,
    `- Subscription Status: ${sanitizeText(snapshot.subscriptionStatus ?? 'UNKNOWN')}`,
    `- Enabled Modules: ${snapshot.enabledKeys.length}`,
    `- Locked Modules: ${snapshot.lockedKeys.length}`,
    `- Hidden Modules: ${snapshot.hiddenKeys.length}`,
  ].join('\n');
}
