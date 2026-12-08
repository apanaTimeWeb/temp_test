// RESPONSIBILITY: Domain event emitter & audit/analytics hook dispatcher for backend-admin (Rule 108-110).
// FLOW: Service/Interceptor -> AdminDomainEventService -> Subscribers
import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';

export interface AdminDomainEvent {
  readonly eventId: string;
  readonly eventName: string;
  readonly libraryId: string;
  readonly actorId?: string;
  readonly occurredAt: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

/**
 * [Scope: TENANT_DB] admin-domain-event.service implementation.
 */
@Injectable()
export class AdminDomainEventService {
  private readonly emitter = new EventEmitter();

  emit(eventName: string, libraryId: string, payload: Record<string, unknown>, actorId?: string): AdminDomainEvent {
    const event: AdminDomainEvent = {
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

  on(eventName: string, listener: (event: AdminDomainEvent) => void): void {
    this.emitter.on(eventName, listener);
  }
}
