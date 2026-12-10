// RESPONSIBILITY: Ambient host contract stubs for standalone compilation of data-resilience-posture.
// FLOW: data-resilience-posture tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

export interface SuperadminCoreContractsStub {
  readonly requestId: string;
  readonly actorId: string;
  readonly roleId: string;
}
