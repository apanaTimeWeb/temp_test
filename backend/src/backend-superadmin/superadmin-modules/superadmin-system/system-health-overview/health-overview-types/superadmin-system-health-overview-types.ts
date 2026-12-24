// RESPONSIBILITY: Domain contracts and repository port for superadmin-system-health-overview.
// FLOW: Controller/Service/Repository -> superadmin-system-health-overview-types.ts

export interface SystemRuntimeControlsState {
  apiRateLimiter: boolean;
  queueWorkers: boolean;
  dbReadReplicaRouter: boolean;
  webhookEgress: boolean;
  apmDistributedTracing: boolean;
  maintenanceGate: boolean;
}

export interface SystemDeploymentRecord {
  version: string;
  commitSha: string;
  author: string;
  timestamp: string;
  status: 'Live' | 'Superseded' | 'Rolled Back';
  notes: string;
}

export interface SystemHealthDatabaseProbe {
  postgresMaster: 'UP' | 'DOWN';
  outboxLagEvents: number;
  outboxFailedEvents: number;
  outboxDeadLetterEvents?: number;
  completedBackupsCount?: number;
  lastBackupAt?: string | null;
  dbLatencyMs: number;
  dbConnections: number;
  dbSizeMb: number;
}

export interface SystemHealthAuditMeta {
  actorId: string;
  roleId?: string;
  requestId?: string;
  ipAddress?: string | null;
}

export interface SystemHealthRepositoryPort {
  checkDatabaseHealth(): Promise<SystemHealthDatabaseProbe>;
  getStateAsync<T>(id: string): Promise<T | null>;
  recordAndPersistAsync(params: {
    stateId?: string;
    statePayload?: unknown;
    operation: string;
    resourceId: string;
    auditMeta: SystemHealthAuditMeta;
    auditDetail?: Record<string, unknown>;
  }): Promise<void>;
}
