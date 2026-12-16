// RESPONSIBILITY: UI prop and view-model contracts for superadmin_security/security_threats panels.
// FLOW: Hook -> OperationsPanels -> typed props

import type {
  SecurityThreatCreateDto,
  SecurityThreatSeverityDto,
  SecurityThreatStatusDto,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/schemas/SuperadminSecurityThreatsSchema';

export interface SuperadminSecurityFailedLogin {
  readonly id: string;
  readonly ip: string;
  readonly user: string;
  readonly time: string;
  readonly reason: string;
  readonly severity: SecurityThreatSeverityDto;
  readonly status: SecurityThreatStatusDto;
  readonly description: string;
}

export interface SuperadminSecurityOperationsPanelsProps {
  readonly failedLogins: readonly SuperadminSecurityFailedLogin[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly searchQuery: string;
  readonly severityFilter: 'ALL' | SecurityThreatSeverityDto;
  readonly statusFilter: 'ALL' | SecurityThreatStatusDto;
  readonly onSearchChange: (value: string) => void;
  readonly onSeverityFilterChange: (value: 'ALL' | SecurityThreatSeverityDto) => void;
  readonly onStatusFilterChange: (value: 'ALL' | SecurityThreatStatusDto) => void;
  readonly onPageChange: (page: number) => void;
  readonly onPageSizeChange: (limit: number) => void;
  readonly onResetFilters: () => void;
  readonly handleExportLogs: () => void;
  readonly onRefresh?: () => Promise<void> | void;
  readonly onReportThreat: (payload: SecurityThreatCreateDto) => Promise<boolean>;
  readonly onMitigateThreat: (id: string, sourceIp: string) => Promise<void>;
  readonly isSubmitting?: boolean;
  readonly mitigatingId?: string | null;
}
