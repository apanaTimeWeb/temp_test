// RESPONSIBILITY: Application use-case service for superadmin-navigation/navigation-shell.
// FLOW: Query/Command Controllers -> SuperadminNavigationShellService -> SuperadminNavigationShellRepository

import { BadRequestException, Injectable } from '@nestjs/common';
import type { z } from 'zod';

function formatNavShellZodIssues(error: z.ZodError, fallback: string): string {
  const parts = error.issues.slice(0, 3).map((issue) => {
    const field = issue.path.length > 0 ? String(issue.path.join('.')).replace(/[^a-zA-Z0-9._-]/g, '') : 'payload';
    const msg = issue.message.replace(/\s+/g, ' ').trim().slice(0, 100);
    return `${field}: ${msg}`;
  });
  return parts.length > 0 ? `${fallback} (${parts.join('; ')})` : fallback;
}

import {
  ListNavigationShellAlertsQuerySchema,
  UpdateNavigationShellPreferencesSchema,
  type NavigationShellAlertRecord,
  type NavigationShellContextData,
  type NavigationShellDensity,
  type NavigationShellPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';
import type { NavigationShellAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell.repository.js';

export interface NavigationShellStorePort {
  getContext(actorId: string, roleId: string): Promise<NavigationShellContextData>;
  listAlerts(
    actorId: string,
    page: number,
    limit: number,
  ): Promise<{ items: NavigationShellAlertRecord[]; unreadCount: number; meta: NavigationShellPaginationMeta }>;
  updatePreferences(
    actorId: string,
    density: NavigationShellDensity,
    meta: NavigationShellAuditMeta,
  ): Promise<{ actorId: string; density: NavigationShellDensity }>;
  markAlertRead(
    actorId: string,
    alertId: string,
    meta: NavigationShellAuditMeta,
  ): Promise<{ id: string; unread: false }>;
  markAllAlertsRead(actorId: string, meta: NavigationShellAuditMeta): Promise<{ markedCount: number }>;
  signOut(actorId: string, sessionId: string, meta: NavigationShellAuditMeta): Promise<{ signedOut: true }>;
}

export interface NavigationShellActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

@Injectable()
export class SuperadminNavigationShellService {
  constructor(private readonly store: NavigationShellStorePort) {}

  async getContext(actor: NavigationShellActorContext) {
    const data = await this.store.getContext(actor.actorId, actor.roleId);
    return {
      success: true as const,
      message: 'Navigation shell context loaded.',
      data,
      requestId: actor.requestId,
      statusCode: 200,
    };
  }

  async listAlerts(actor: NavigationShellActorContext, query: Record<string, unknown>) {
    const parsed = ListNavigationShellAlertsQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException(formatNavShellZodIssues(parsed.error, 'Invalid alerts query parameters.'));
    }
    const result = await this.store.listAlerts(actor.actorId, parsed.data.page, parsed.data.limit);
    return {
      success: true as const,
      message: 'Navigation alerts loaded.',
      data: {
        items: result.items,
        unreadCount: result.unreadCount,
      },
      meta: result.meta,
      requestId: actor.requestId,
      statusCode: 200,
    };
  }

  async updatePreferences(
    actor: NavigationShellActorContext,
    idempotencyKey: string,
    payload: unknown,
  ) {
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new BadRequestException('Idempotency-Key header is required.');
    }
    const parsed = UpdateNavigationShellPreferencesSchema.safeParse(payload);
    if (!parsed.success) {
      throw new BadRequestException(formatNavShellZodIssues(parsed.error, 'Invalid navigation shell preferences payload.'));
    }
    const data = await this.store.updatePreferences(actor.actorId, parsed.data.density, {
      requestId: actor.requestId,
      roleId: actor.roleId,
      ipAddress: actor.ipAddress,
    });
    return {
      success: true as const,
      message: 'Navigation shell preferences updated.',
      data,
      requestId: actor.requestId,
      statusCode: 200,
    };
  }

  async markAlertRead(
    actor: NavigationShellActorContext,
    alertId: string,
    idempotencyKey: string,
  ) {
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new BadRequestException('Idempotency-Key header is required.');
    }
    const data = await this.store.markAlertRead(actor.actorId, alertId, {
      requestId: actor.requestId,
      roleId: actor.roleId,
      ipAddress: actor.ipAddress,
    });
    return {
      success: true as const,
      message: 'Alert marked as read.',
      data,
      requestId: actor.requestId,
      statusCode: 200,
    };
  }

  async markAllAlertsRead(actor: NavigationShellActorContext, idempotencyKey: string) {
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new BadRequestException('Idempotency-Key header is required.');
    }
    const data = await this.store.markAllAlertsRead(actor.actorId, {
      requestId: actor.requestId,
      roleId: actor.roleId,
      ipAddress: actor.ipAddress,
    });
    return {
      success: true as const,
      message: 'All notifications marked as read.',
      data,
      requestId: actor.requestId,
      statusCode: 200,
    };
  }

  async signOut(actor: NavigationShellActorContext, idempotencyKey: string) {
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new BadRequestException('Idempotency-Key header is required.');
    }
    const data = await this.store.signOut(actor.actorId, actor.sessionId, {
      requestId: actor.requestId,
      roleId: actor.roleId,
      ipAddress: actor.ipAddress,
    });
    return {
      success: true as const,
      message: 'Superadmin session signed out.',
      data,
      requestId: actor.requestId,
      statusCode: 200,
    };
  }
}
