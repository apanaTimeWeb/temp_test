// RESPONSIBILITY: Domain event emitter & audit/analytics hook dispatcher for backend-manager (Rule 108-110).
// FLOW: Service/Interceptor -> ManagerDomainEventService -> Subscribers
import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';

export interface ManagerDomainEvent {
  readonly eventId: string;
  readonly eventName: string;
  readonly libraryId: string;
  readonly actorId?: string;
  readonly occurredAt: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

/**
 * [Scope: TENANT_DB] manager-domain-event.service implementation.
 */
@Injectable()
export class ManagerDomainEventService {
  private readonly emitter = new EventEmitter();

  emit(eventName: string, libraryId: string, payload: Record<string, unknown>, actorId?: string): ManagerDomainEvent {
    const event: ManagerDomainEvent = {
      eventId: randomUUID(),
      eventName,
      libraryId,
      actorId,
      occurredAt: new Date().toISOString(),
      payload,
    };
    this.emitter.emit(eventName, event);
    return event;
  }

  on(eventName: string, listener: (event: ManagerDomainEvent) => void): void {
    this.emitter.on(eventName, listener);
  }
}
