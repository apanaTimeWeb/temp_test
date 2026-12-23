// RESPONSIBILITY: Request/response contract for libraries-overview directory commands (auto-code, optional org/status/plan on create, strict updates).
// FLOW: LibraryDirectoryCommandController | LibrarySettingsRepository | superadmin-libraries-overview-runtime.factory.ts -> superadmin-libraries-overview-library-update-request.dto.ts

import { BadRequestException } from '@nestjs/common';

import { z } from 'zod';

import { uuid } from '@/core/database/database-policy.js';
import { snapshotLibraryDraft } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';
import { snapshotOrganization, type Organization } from '@/core/tenant-registry/repositories/core-library-organization.repository.js';

import type { LibraryDraft } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

const emptyToNull = (v: unknown): unknown => (typeof v === 'string' && v.trim() === '' ? null : v);
const hasControlChars = (v: string): boolean => /[\x00-\x1f\x7f]/.test(v);

const settings = z
  .object({
    adminPanelEnabled: z.boolean().optional(),
    managerModules: z
      .object({
        attendance: z.boolean().optional(),
        qr_scanner: z.boolean().optional(),
        seats_matrix: z.boolean().optional(),
        lockers: z.boolean().optional(),
        fee_collection: z.boolean().optional(),
        renewals: z.boolean().optional(),
        daily_settlement: z.boolean().optional(),
        expenses: z.boolean().optional(),
        whatsapp: z.boolean().optional(),
        id_card: z.boolean().optional(),
        complaints: z.boolean().optional(),
      })
      .strict()
      .optional(),
    name: z.string().trim().min(1).max(120).refine((v) => !hasControlChars(v)).optional(),
    city: z.string().trim().min(1).max(120).refine((v) => !hasControlChars(v)).optional(),
    ownerName: z.preprocess(emptyToNull, z.string().trim().max(120).refine((v) => !hasControlChars(v)).nullable().optional()),
    contactEmail: z.preprocess(emptyToNull, z.string().trim().email().max(254).refine((v) => !hasControlChars(v)).nullable().optional()),
    contactPhone: z.preprocess(emptyToNull, z.string().trim().max(32).refine(
      (v) => !hasControlChars(v) && /^\+?[0-9][0-9 ()-]*$/.test(v) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15,
      'Invalid contact phone number',
    ).nullable().optional()),
    taxRegistrationNumber: z.preprocess(emptyToNull, z.string().trim().max(32).refine((v) => !hasControlChars(v)).transform((v) => v.toUpperCase()).nullable().optional()),
  })
  .strict()
  .refine((v) => Object.values(v).some((val) => val !== undefined));

const lifecycle = z.object({ status: z.enum(['Active', 'Trial', 'Maintenance', 'Suspended']) }).strict();

const CreateStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'TRIAL', 'MAINTENANCE', 'SUSPENDED']);
const BillingCycleSchema = z.enum(['MONTHLY', 'HALF_YEARLY', 'YEARLY']);

const CreateDirectoryBodySchema = z
  .object({
    code: z
      .preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim().toUpperCase() : v), z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,31}$/).optional()),
    name: z.string().trim().min(1).max(120),
    city: z.string().trim().min(1).max(120),
    status: CreateStatusSchema.optional(),
    planId: z.string().uuid().optional(),
    billingCycle: BillingCycleSchema.optional(),
    isTrial: z.boolean().optional(),
    couponCode: z
      .preprocess(
        (v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim().toUpperCase() : v),
        z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,31}$/).optional(),
      ),
    organization: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export type LibraryCreateStatus = z.infer<typeof CreateStatusSchema>;
export type LibraryCreateBillingCycle = z.infer<typeof BillingCycleSchema>;

export type DirectoryCommand =
  | {
      kind: 'create';
      code?: string;
      name: string;
      city: string;
      status?: LibraryCreateStatus;
      planId?: string;
      billingCycle?: LibraryCreateBillingCycle;
      isTrial?: boolean;
      couponCode?: string;
      organization?: Organization;
    }
  | { kind: 'replace'; id: string; revision: number; draft: LibraryDraft }
  | { kind: 'status'; id: string; revision: number; status: 'ACTIVE' | 'TRIAL' | 'MAINTENANCE' | 'SUSPENDED' }
  | { kind: 'settings'; id: string; revision: number; settings: z.infer<typeof settings> };

function parseCreateCommand(body: unknown): Extract<DirectoryCommand, { kind: 'create' }> {
  const parsed = CreateDirectoryBodySchema.safeParse(body);
  if (!parsed.success) throw new BadRequestException('VALIDATION.DTO.FAILED');
  const d = parsed.data;
  if (/[\x00-\x1f\x7f]/.test(d.name + d.city)) throw new BadRequestException('VALIDATION.DTO.FAILED');
  let org: Organization | undefined;
  if (d.organization !== undefined) {
    try {
      org = snapshotOrganization(d.organization);
    } catch {
      throw new BadRequestException('VALIDATION.DTO.FAILED');
    }
  }
  return {
    kind: 'create',
    ...(d.code !== undefined ? { code: d.code } : {}),
    name: d.name,
    city: d.city,
    ...(d.status !== undefined ? { status: d.status } : {}),
    ...(d.planId !== undefined ? { planId: d.planId.toLowerCase() } : {}),
    ...(d.billingCycle !== undefined ? { billingCycle: d.billingCycle } : {}),
    ...(d.isTrial !== undefined ? { isTrial: d.isTrial } : {}),
    ...(d.couponCode !== undefined ? { couponCode: d.couponCode } : {}),
    ...(org !== undefined ? { organization: org } : {}),
  };
}

export function parseDirectoryCommand(
  kind: DirectoryCommand['kind'],
  id: string | undefined,
  match: unknown,
  body: unknown,
): DirectoryCommand {
  if (kind === 'create') return parseCreateCommand(body);
  if (!uuid(id) || typeof match !== 'string' || !/^"(0|[1-9][0-9]{0,9})"$/.test(match)) {
    throw new BadRequestException('VALIDATION.DTO.FAILED');
  }
  const revision = Number(match.slice(1, -1));
  if (revision >= 2147483647) throw new BadRequestException('VALIDATION.DTO.FAILED');
  const target = { id: id.toLowerCase(), revision };
  if (kind === 'replace') return { kind, ...target, draft: snapshotLibraryDraft(body) };
  if (kind === 'status') {
    const parsed = lifecycle.safeParse(body);
    if (!parsed.success) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const statusMap = { Active: 'ACTIVE', Trial: 'TRIAL', Maintenance: 'MAINTENANCE', Suspended: 'SUSPENDED' } as const;
    return { kind, ...target, status: statusMap[parsed.data.status] };
  }
  const parsed = settings.safeParse(body);
  if (!parsed.success) throw new BadRequestException('VALIDATION.DTO.FAILED');
  return { kind, ...target, settings: parsed.data };
}
