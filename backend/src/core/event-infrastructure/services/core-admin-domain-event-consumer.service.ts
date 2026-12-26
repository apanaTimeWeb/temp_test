// RESPONSIBILITY: Internal consumer service for published Admin domain outbox events with structured Logger telemetry, bounded ring metrics, and optional domain hooks.
// FLOW: AdminDomainOutboxDispatchService -> CoreAdminDomainEventConsumerService -> Logger + bounded metrics + optional callback hooks

import { Logger } from '@nestjs/common';

import type { ClaimedAdminDomainEvent } from '@/core/event-infrastructure/repositories/core-admin-domain-dispatch.repository.js';
import type { CoreAdminDomainNotificationProjectorService } from '@/core/event-infrastructure/services/core-admin-domain-notification-projector.service.js';
import type { CoreAdminFraudAlertProjectorService } from '@/core/event-infrastructure/services/core-admin-fraud-alert-projector.service.js';
import { CoreExternalNotificationDispatcherService } from '@/core/notifications/services/core-external-notification-dispatcher.service.js';

export const ADMIN_DOMAIN_FAMILIES = Object.freeze([
  'ADMIN.SETTINGS_PROFILE',
  'MEMBER.BLACKLIST',
  'FINANCE.SECURITY_DEPOSIT',
  'ADMIN.STAFF_PAYROLL',
  'COMMUNICATION.WHATSAPP_TEMPLATE',
  'COMMUNICATION.NOTICE',
  'COMMUNICATION.WHATSAPP_LOG',
] as const);

export type AdminDomainFamily = typeof ADMIN_DOMAIN_FAMILIES[number] | 'OTHER';
export type AdminDomainEventHook = (event: Readonly<ClaimedAdminDomainEvent>, domain: AdminDomainFamily) => Promise<void> | void;

export interface AdminDomainConsumedEventSummary {
  readonly eventId: string;
  readonly eventType: string;
  readonly domain: AdminDomainFamily;
  readonly aggregateId: string;
  readonly consumedAt: string;
}

export interface AdminDomainConsumerMetrics {
  readonly publishedCount: number;
  readonly byDomain: Readonly<Record<AdminDomainFamily, number>>;
  readonly lastEventAt: string | null;
  readonly recentEvents: readonly AdminDomainConsumedEventSummary[];
}

export type AdminDomainNotificationDispatcher = Pick<CoreExternalNotificationDispatcherService, 'dispatchEvent'>;
export type AdminDomainNotificationProjector = Pick<CoreAdminDomainNotificationProjectorService, 'projectEvent'>;
export type AdminDomainFraudAlertProjector = Pick<CoreAdminFraudAlertProjectorService, 'projectEvent'>;

export interface CoreAdminDomainEventConsumerOptions {
  readonly maxRecentEvents?: number;
  readonly logger?: Pick<Logger, 'log' | 'warn'>;
  readonly hooks?: Partial<Record<AdminDomainFamily, AdminDomainEventHook>>;
  readonly onAny?: AdminDomainEventHook;
  readonly notificationDispatcher?: AdminDomainNotificationDispatcher | null;
  readonly notificationProjector?: AdminDomainNotificationProjector | null;
  readonly fraudAlertProjector?: AdminDomainFraudAlertProjector | null;
}

const DEFAULT_MAX_RECENT_EVENTS = 100;

/** Maps an Admin domain event type to its canonical consumer family key. */
export function resolveAdminDomainFamily(eventType: string): AdminDomainFamily {
  if (eventType.startsWith('ADMIN.SETTINGS_PROFILE.')) return 'ADMIN.SETTINGS_PROFILE';
  if (eventType.startsWith('MEMBER.BLACKLIST.') || eventType.startsWith('ADMIN.MEMBERS_BLACKLIST.')) return 'MEMBER.BLACKLIST';
  if (eventType.startsWith('FINANCE.SECURITY_DEPOSIT.')) return 'FINANCE.SECURITY_DEPOSIT';
  if (eventType.startsWith('ADMIN.STAFF_PAYROLL.')) return 'ADMIN.STAFF_PAYROLL';
  if (eventType.startsWith('COMMUNICATION.WHATSAPP_TEMPLATE.')) return 'COMMUNICATION.WHATSAPP_TEMPLATE';
  if (eventType.startsWith('COMMUNICATION.NOTICE.') || eventType.startsWith('ADMIN.COMMUNICATION_NOTICE.')) return 'COMMUNICATION.NOTICE';
  if (eventType.startsWith('COMMUNICATION.WHATSAPP_LOG.')) return 'COMMUNICATION.WHATSAPP_LOG';
  return 'OTHER';
}

function createZeroCounters(): Record<AdminDomainFamily, number> {
  return {
    'ADMIN.SETTINGS_PROFILE': 0,
    'MEMBER.BLACKLIST': 0,
    'FINANCE.SECURITY_DEPOSIT': 0,
    'ADMIN.STAFF_PAYROLL': 0,
    'COMMUNICATION.WHATSAPP_TEMPLATE': 0,
    'COMMUNICATION.NOTICE': 0,
    'COMMUNICATION.WHATSAPP_LOG': 0,
    OTHER: 0,
  };
}

export class CoreAdminDomainEventConsumerService {
  private readonly maxRecentEvents: number;
  private readonly logger: Pick<Logger, 'log' | 'warn'>;
  private readonly hooks: Partial<Record<AdminDomainFamily, AdminDomainEventHook>>;
  private readonly onAny?: AdminDomainEventHook;
  private readonly notificationDispatcher: AdminDomainNotificationDispatcher | null;
  private readonly notificationProjector: AdminDomainNotificationProjector | null;
  private readonly fraudAlertProjector: AdminDomainFraudAlertProjector | null;
  private readonly byDomain: Record<AdminDomainFamily, number> = createZeroCounters();
  private readonly recentRing: AdminDomainConsumedEventSummary[] = [];
  private publishedCount = 0;
  private lastEventAt: string | null = null;

  constructor(options: CoreAdminDomainEventConsumerOptions = {}) {
    const reqMax = options.maxRecentEvents ?? DEFAULT_MAX_RECENT_EVENTS;
    this.maxRecentEvents = Number.isSafeInteger(reqMax) && reqMax >= 1 && reqMax <= 1000 ? reqMax : DEFAULT_MAX_RECENT_EVENTS;
    this.logger = options.logger ?? new Logger(CoreAdminDomainEventConsumerService.name);
    this.hooks = options.hooks ? { ...options.hooks } : {};
    this.onAny = options.onAny;
    this.notificationDispatcher = options.notificationDispatcher === undefined
      ? new CoreExternalNotificationDispatcherService()
      : options.notificationDispatcher;
    this.notificationProjector = options.notificationProjector ?? null;
    this.fraudAlertProjector = options.fraudAlertProjector ?? null;
  }

  /** Consumes one published Admin domain event without throwing on hook failures. */
  async consume(event: Readonly<ClaimedAdminDomainEvent>): Promise<void> {
    const domain = resolveAdminDomainFamily(event.eventType);
    const consumedAt = new Date().toISOString();
    this.publishedCount += 1;
    this.byDomain[domain] += 1;
    this.lastEventAt = consumedAt;
    this.recentRing.push(Object.freeze({ eventId: event.eventId, eventType: event.eventType, domain, aggregateId: event.aggregateId, consumedAt }));
    if (this.recentRing.length > this.maxRecentEvents) this.recentRing.shift();

    this.logger.log({
      event: 'ADMIN_OUTBOX.CONSUMED',
      domain,
      eventId: event.eventId,
      eventType: event.eventType,
      aggregateId: event.aggregateId,
      schemaVersion: event.schemaVersion,
      consumedAt,
    });
    await this.invokeNotificationProjector(event, domain);
    await this.invokeFraudAlertProjector(event, domain);
    await this.invokeNotificationDispatcher(event, domain);
    await this.invokeHook(this.hooks[domain], event, domain);
    await this.invokeHook(this.onAny, event, domain);
  }

  private async invokeNotificationProjector(event: Readonly<ClaimedAdminDomainEvent>, domain: AdminDomainFamily): Promise<void> {
    if (!this.notificationProjector) return;
    try {
      await this.notificationProjector.projectEvent(event);
    } catch {
      this.logger.warn({ event: 'ADMIN_OUTBOX.NOTIFICATION_PROJECT_FAILED', domain, eventId: event.eventId, eventType: event.eventType });
    }
  }

  private async invokeFraudAlertProjector(event: Readonly<ClaimedAdminDomainEvent>, domain: AdminDomainFamily): Promise<void> {
    if (!this.fraudAlertProjector) return;
    try {
      await this.fraudAlertProjector.projectEvent(event);
    } catch {
      this.logger.warn({ event: 'ADMIN_OUTBOX.FRAUD_ALERT_PROJECT_FAILED', domain, eventId: event.eventId, eventType: event.eventType });
    }
  }

  private async invokeNotificationDispatcher(event: Readonly<ClaimedAdminDomainEvent>, domain: AdminDomainFamily): Promise<void> {
    if (!this.notificationDispatcher) return;
    try {
      await this.notificationDispatcher.dispatchEvent(event.eventType, event.payload);
    } catch {
      this.logger.warn({ event: 'ADMIN_OUTBOX.NOTIFICATION_DISPATCH_FAILED', domain, eventId: event.eventId, eventType: event.eventType });
    }
  }

  private async invokeHook(hook: AdminDomainEventHook | undefined, event: Readonly<ClaimedAdminDomainEvent>, domain: AdminDomainFamily): Promise<void> {
    if (!hook) return;
    try {
      await hook(event, domain);
    } catch {
      this.logger.warn({ event: 'ADMIN_OUTBOX.CONSUMER_HOOK_FAILED', domain, eventId: event.eventId, eventType: event.eventType });
    }
  }

  /** Returns an immutable snapshot of in-memory consumer metrics and recent ring buffer. */
  getMetrics(): AdminDomainConsumerMetrics {
    return Object.freeze({
      publishedCount: this.publishedCount,
      byDomain: Object.freeze({ ...this.byDomain }),
      lastEventAt: this.lastEventAt,
      recentEvents: Object.freeze([...this.recentRing]),
    });
  }
}
