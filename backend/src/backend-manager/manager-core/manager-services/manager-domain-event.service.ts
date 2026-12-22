// RESPONSIBILITY: Ephemeral in-process domain hook dispatcher for backend-manager (NOT a durable outbox replacement; Rules 0G-C, 27).
// FLOW: service callers -> ManagerDomainEventService -> registered local listeners

import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

export interface ManagerDomainEvent {
  readonly eventId: string;
  readonly eventName: string;
  readonly libraryId: string;
  readonly actorId?: string;
  readonly occurredAt: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

/**
 * Ephemeral in-process event dispatcher for local hooks.
 * Durable cross-module events MUST be persisted atomically into `public.outbox_events` (Rule 27).
 */
@Injectable()
export class ManagerDomainEventService {
  private readonly emitter = new EventEmitter();

  emit(
    eventName: string,
    libraryId: string,
    payload: Readonly<Record<string, unknown>>,
    actorId?: string,
  ): ManagerDomainEvent {
    const cleanName = eventName?.trim();
    const cleanLibraryId = libraryId?.trim();
    if (!cleanName) throw new Error('EVENT.NAME.REQUIRED');
    if (!cleanLibraryId) throw new Error('EVENT.LIBRARY_ID.REQUIRED');

    const event: ManagerDomainEvent = {
      eventId: randomUUID(),
      eventName: cleanName,
      libraryId: cleanLibraryId,
      actorId: actorId?.trim() || undefined,
      occurredAt: new Date().toISOString(),
      payload,
    };
    this.emitter.emit(cleanName, event);
    return event;
  }

  on(eventName: string, listener: (event: ManagerDomainEvent) => void): void {
    this.emitter.on(eventName, listener);
  }

  off(eventName: string, listener: (event: ManagerDomainEvent) => void): void {
    this.emitter.off(eventName, listener);
  }
}
