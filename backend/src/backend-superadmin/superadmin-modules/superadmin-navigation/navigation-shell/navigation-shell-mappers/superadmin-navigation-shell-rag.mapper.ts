// RESPONSIBILITY: PII-safe RAG markdown mappers for superadmin-navigation/navigation-shell.
import type {
  NavigationShellAlertRecord,
  NavigationShellContextData,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';

export function mapNavigationShellContextToRag(context: NavigationShellContextData): string {
  const maskedEmail = context.email.includes('@') ? `***@${context.email.split('@')[1]}` : 'redacted';
  return [
    '# Superadmin Navigation Shell Context',
    `- Role: ${context.role}`,
    `- Status: ${context.status}`,
    `- Email: ${maskedEmail}`,
    `- Density: ${context.density}`,
    `- Unread Alerts: ${context.unreadAlertsCount}`,
  ].join('\n');
}

export function mapNavigationShellAlertsToRag(items: ReadonlyArray<NavigationShellAlertRecord>, unreadCount: number): string {
  if (items.length === 0) {
    return '# Navigation Shell Alerts\n\nNo active alerts found.';
  }
  const lines = items.map((a) => `- [${a.tone.toUpperCase()}] ${a.title} (${a.unread ? 'UNREAD' : 'READ'})`);
  return ['# Navigation Shell Alerts', `Unread: ${unreadCount}`, ...lines].join('\n');
}
