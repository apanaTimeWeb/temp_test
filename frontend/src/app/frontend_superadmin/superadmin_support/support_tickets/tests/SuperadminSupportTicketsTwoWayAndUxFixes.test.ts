import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUPPORT_TICKETS_API } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';
import {
  SUPERADMIN_SUPPORT_TICKETS_ASSIGNEE_OPTIONS,
  SUPERADMIN_SUPPORT_TICKET_TYPES,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import {
  buildSupportTicketCreatePayload,
  formatAccessLeaseRemaining,
  formatFirstResponseDuration,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewMappers';

const LEAF_DIR = resolve(__dirname, '..');

describe('support_tickets deep fixes regressions', () => {
  it('exposes module-local library and agent lookup endpoints without fake agents', () => {
    expect(SUPERADMIN_SUPPORT_TICKETS_API.LIBRARIES).toBe('/api/v1/superadmin/support/tickets/libraries');
    expect(SUPERADMIN_SUPPORT_TICKETS_API.AGENTS).toBe('/api/v1/superadmin/support/tickets/agents');
    expect(SUPERADMIN_SUPPORT_TICKETS_API.ATTACHMENT('TKT/1')).toBe('/api/v1/superadmin/support/tickets/TKT%2F1/attachment');
    expect(SUPERADMIN_SUPPORT_TICKETS_ASSIGNEE_OPTIONS).not.toContain('Sample Agent A');
    expect(SUPERADMIN_SUPPORT_TICKETS_ASSIGNEE_OPTIONS).not.toContain('Sample Agent B');
    expect(SUPERADMIN_SUPPORT_TICKET_TYPES).toContain('Other');
    const tabs = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsDetailTabs.tsx'), 'utf8');
    expect(tabs).not.toContain('Simulated download');
    expect(tabs).toContain('fetchSupportTicketAttachmentBlob');
  });

  it('formats real first-response durations and ISO access lease expiry honestly', () => {
    expect(formatFirstResponseDuration(null)).toBe('—');
    expect(formatFirstResponseDuration(0)).toBe('0m');
    expect(formatFirstResponseDuration(42)).toBe('42m');
    expect(formatFirstResponseDuration(135)).toBe('2h 15m');

    const pastIso = new Date(Date.now() - 5 * 60_000).toISOString();
    const futureIso = new Date(Date.now() + 90 * 60_000).toISOString();
    expect(formatAccessLeaseRemaining(pastIso).expired).toBe(true);
    expect(formatAccessLeaseRemaining(futureIso).expired).toBe(false);
    expect(formatAccessLeaseRemaining(undefined).expired).toBe(true);
  });

  it('passes real libraryId UUID instead of generating slug IDs', () => {
    const payload = buildSupportTicketCreatePayload({
      id: '11111111-1111-4111-8111-111111111111',
      libraryId: '7c16444b-c5fb-4a67-bcde-52b2c6379884',
      tenant: 'E2E Central Library',
      category: 'Other',
      priority: 'Urgent',
      status: 'Open',
      assignee: 'Unassigned',
      slaBreach: false,
      age: 'Just now',
      replies: 0,
      hasAttachment: false,
      subject: 'Scanner offline',
      desc: 'Cannot scan badges',
    });
    expect(payload.libraryId).toBe('7c16444b-c5fb-4a67-bcde-52b2c6379884');
  });

  it('removes black-on-black icon badge and misleading lease/SLA copy', () => {
    const hero = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsHeroControls.tsx'), 'utf8');
    const grant = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsGrantAccessModal.tsx'), 'utf8');
    const kpi = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsOverviewKpiCards.tsx'), 'utf8');
    const pageClient = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsOverviewPageClient.tsx'), 'utf8');

    expect(hero).not.toContain('bg-surface text-on-primary');
    expect(hero).toContain('min-h-11');
    expect(SUPERADMIN_SUPPORT_TICKETS_API.ACCESS_LEASE('TKT/1')).toBe('/api/v1/superadmin/support/tickets/TKT%2F1/access-lease');
    expect(grant).toContain('public.support_access_grants');
    expect(grant).toContain('Persisted DB Lease + Immutable Audit Log');
    expect(grant).toContain('motion-safe:active:scale-[0.97]');
    expect(kpi).not.toContain('24/7 Priority Support Desk');
    expect(pageClient).toContain('fetchAllSupportTickets');
    const createModal = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsCreateModal.tsx'), 'utf8');
    expect(createModal).toContain('zodResolver(SupportTicketCreateFormSchema)');
    expect(createModal).toContain('useSuperadminSupportTicketsOverviewConfirm');
    const lookups = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminSupportTicketLookups.ts'), 'utf8');
    expect(lookups).toContain('SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedLibraries');
    expect(lookups).toContain('SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedAgents');
  });
});
