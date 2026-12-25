// RESPONSIBILITY: Local SQL row, repository input, actor, audit, and outbox types for WhatsApp templates.
// FLOW: mappers | repositories | service -> admin-communication-whatsapp-templates.types.ts

import type { AdminWhatsappDispatchModeType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

export interface AdminWhatsappTemplateSqlRow {
  id: string;
  library_id: string;
  template_key: string;
  title: string;
  category: string | null;
  icon: string | null;
  body: string;
  trigger_event: string | null;
  dispatch_mode: string;
  revision?: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface AdminWhatsappTemplateActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly ipAddress?: string | null;
}

export interface AdminWhatsappTemplateCreateInput {
  readonly libraryId: string;
  readonly templateKey: string;
  readonly title: string;
  readonly category: string | null;
  readonly icon: string | null;
  readonly body: string;
  readonly triggerEvent: string | null;
  readonly dispatchMode: AdminWhatsappDispatchModeType;
}

export interface AdminWhatsappTemplateUpdatePatch {
  readonly title?: string;
  readonly category?: string | null;
  readonly icon?: string | null;
  readonly body?: string;
  readonly triggerEvent?: string | null;
  readonly dispatchMode?: AdminWhatsappDispatchModeType;
  readonly expectedRevision?: number;
}

export interface AdminWhatsappTemplateAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Readonly<Record<string, unknown>> | null;
  readonly newValue?: Readonly<Record<string, unknown>> | null;
  readonly detail?: string | null;
  readonly ipAddress?: string | null;
}

export interface AdminWhatsappTemplateOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface AdminWhatsappTemplateValidationError {
  readonly field: string;
  readonly message: string;
}
