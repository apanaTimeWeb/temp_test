// RESPONSIBILITY: Formats system health overview telemetry into RAG-ready chunk payloads when ?format=rag is requested.
// FLOW: SuperadminSystemHealthOverviewService -> SuperadminSystemHealthOverviewRagMapper -> Controller response

export interface SystemHealthRagChunk {
  readonly id: string;
  readonly source: 'superadmin-system-health-overview';
  readonly text: string;
  readonly metadata: Record<string, unknown>;
}

export interface SystemHealthOverviewRagResponse {
  readonly format: 'rag';
  readonly status: string;
  readonly checkedAt: string;
  readonly chunks: readonly SystemHealthRagChunk[];
}

export class SuperadminSystemHealthOverviewRagMapper {
  static toRagResponse(overview: {
    readonly status: string;
    readonly postgresMaster: string;
    readonly redisLeaseStore: string;
    readonly outboxLagEvents: number;
    readonly checkedAt: string;
    readonly services: ReadonlyArray<{
      readonly id: string;
      readonly name: string;
      readonly category: string;
      readonly status: string;
      readonly latency: string;
      readonly memory: string;
    }>;
  }): SystemHealthOverviewRagResponse {
    return {
      format: 'rag',
      status: overview.status,
      checkedAt: overview.checkedAt,
      chunks: [
        {
          id: 'system-health:summary',
          source: 'superadmin-system-health-overview',
          text: `System health is ${overview.status}. PostgreSQL master: ${overview.postgresMaster}. Redis lease store: ${overview.redisLeaseStore}. Outbox lag events: ${overview.outboxLagEvents}.`,
          metadata: {
            status: overview.status,
            postgresMaster: overview.postgresMaster,
            redisLeaseStore: overview.redisLeaseStore,
            outboxLagEvents: overview.outboxLagEvents,
          },
        },
        ...overview.services.map((svc) => ({
          id: `system-health:service:${svc.id}`,
          source: 'superadmin-system-health-overview' as const,
          text: `${svc.name} (${svc.category}) is ${svc.status} — latency: ${svc.latency}, memory: ${svc.memory}.`,
          metadata: {
            serviceId: svc.id,
            category: svc.category,
            status: svc.status,
            latency: svc.latency,
          },
        })),
      ],
    };
  }
}
