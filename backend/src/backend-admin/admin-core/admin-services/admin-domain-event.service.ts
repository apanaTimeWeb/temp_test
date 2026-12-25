// RESPONSIBILITY: In-process EventEmitter helper for local admin hooks (NOT a durable outbox; use transactional public.outbox_events for durable events per Rule 50).
// FLOW: controller/service callers -> AdminDomainEventService -> DataSource

import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import type { DataSource } from 'typeorm';

export interface AdminDomainEvent {
  readonly eventId: string;
  readonly eventName: string;
  readonly eventVersion: number;
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId?: string;
  readonly aggregateId?: string;
  readonly correlationId: string;
  readonly occurredAt: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

/**
 * [Scope: TENANT_DB] admin-domain-event.service implementation.
 */
@Injectable()
export class AdminDomainEventService {
  private readonly emitter = new EventEmitter();

  constructor(@Optional() private readonly dataSource?: DataSource) {}

  emit(
    eventName: string,
    libraryId: string,
    payload: Record<string, unknown>,
    actorId?: string,
    options?: { readonly branchId?: string; readonly aggregateId?: string; readonly correlationId?: string },
  ): AdminDomainEvent {
    const event: AdminDomainEvent = {
      eventId: randomUUID(),
      eventName,
      eventVersion: 1,
      libraryId,
      branchId: options?.branchId,
      actorId,
      aggregateId: options?.aggregateId,
      correlationId: options?.correlationId ?? randomUUID(),
      occurredAt: new Date().toISOString(),
      payload,
    };
    this.emitter.emit(eventName, event);
    return event;
  }

  on(eventName: string, listener: (event: AdminDomainEvent) => void): void {
    this.emitter.on(eventName, listener);
  }
}
