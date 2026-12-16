// RESPONSIBILITY: Domain contracts and pagination/filter/audit types for superadmin-security-threats.
// FLOW: threats-controllers -> threats-services -> threats-repositories

export type SecurityThreatSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type SecurityThreatStatus = 'OPEN' | 'MITIGATED';

export interface SecurityThreatRecord {
  readonly id: string;
  readonly severity: SecurityThreatSeverity;
  readonly sourceIp: string;
  readonly description: string;
  readonly status: SecurityThreatStatus;
  readonly detectedAt: string;
  readonly targetEmail?: string | null;
  readonly reason?: string | null;
  readonly mitigatedAt?: string | null;
  readonly mitigatedBy?: string | null;
}

export interface SecurityThreatsListQuery {
  readonly page: number;
  readonly limit: number;
  readonly severity: SecurityThreatSeverity | 'ALL';
  readonly status: SecurityThreatStatus | 'ALL';
  readonly search: string;
}

export interface SecurityThreatsCounts {
  readonly total: number;
  readonly openCount: number;
  readonly mitigatedCount: number;
  readonly criticalCount: number;
}

export interface SecurityThreatsListResult {
  readonly items: readonly SecurityThreatRecord[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  readonly hasPrev: boolean;
  readonly counts: SecurityThreatsCounts;
}

export interface SecurityThreatsAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}
