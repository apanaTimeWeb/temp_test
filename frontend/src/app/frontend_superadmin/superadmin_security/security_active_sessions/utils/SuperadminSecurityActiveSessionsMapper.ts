// RESPONSIBILITY: Pure mapping & fallback meta/scope-count derivation for active session records.
// FLOW: useSuperadminSecurityActiveSessions -> mapActiveSessionsPayload -> UI rows + pagination meta + scope counts

import type {
  ActiveSessionRecordDto,
  ActiveSessionsListPayloadDto,
  ActiveSessionsPaginationMetaDto,
  ActiveSessionsScopeCountsDto,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/schemas/SuperadminSecurityActiveSessionsPolicySchema';
import type { SuperadminSecuritySession } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/types/SuperadminSecurityActiveSessionsOperationsPanelsComponentTypes';

export function formatSessionTimestamp(raw: string | undefined): string {
  if (!raw || raw.trim().length === 0) return '—';
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return raw;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(parsed));
}

export function mapActiveSessionRecord(rec: ActiveSessionRecordDto): SuperadminSecuritySession {
  return {
    id: rec.sessionId,
    user: rec.user?.trim() || rec.actorId || 'Unknown',
    ip: rec.ipAddress || '0.0.0.0',
    device: rec.userAgent || 'Unknown Device',
    location: rec.location?.trim() || 'Unknown',
    time: formatSessionTimestamp(rec.createdAt),
    role: rec.role,
    status: rec.status,
  };
}

export function deriveActiveSessionsView(
  payload: ActiveSessionsListPayloadDto | undefined,
  page: number,
  pageLimit: number,
): {
  sessions: SuperadminSecuritySession[];
  meta: ActiveSessionsPaginationMetaDto;
  scopeCounts: ActiveSessionsScopeCountsDto;
} {
  const sessions = (payload?.items ?? [])
    .filter((rec) => rec.status !== 'REVOKED')
    .map(mapActiveSessionRecord);
  const total = payload?.meta?.total ?? payload?.total ?? sessions.length;
  const meta: ActiveSessionsPaginationMetaDto = payload?.meta ?? {
    total,
    page,
    limit: pageLimit,
    totalPages: Math.max(1, Math.ceil(total / pageLimit)),
    hasNextPage: page * pageLimit < total,
    hasPrevPage: page > 1,
  };
  if (payload?.scopeCounts) {
    return { sessions, meta, scopeCounts: payload.scopeCounts };
  }
  const superadmin = sessions.filter((s) => `${s.role ?? ''} ${s.user}`.toLowerCase().includes('super')).length;
  return {
    sessions,
    meta,
    scopeCounts: {
      all: sessions.length,
      superadmin,
      libraryAdmin: Math.max(0, sessions.length - superadmin),
    },
  };
}
