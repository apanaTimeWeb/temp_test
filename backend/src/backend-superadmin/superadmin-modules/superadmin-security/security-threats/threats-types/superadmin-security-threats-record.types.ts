// RESPONSIBILITY: Shared domain record type for security-threats.
export interface SecurityThreatRecord {
  readonly id: string;
  readonly severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  readonly sourceIp: string;
  readonly description: string;
  readonly status: 'OPEN' | 'MITIGATED';
  readonly detectedAt: string;
}
