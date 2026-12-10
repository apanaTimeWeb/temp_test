// RESPONSIBILITY: Request/response contract for libraries-overview (library update request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: LibraryDirectoryCommandController | LibrarySettingsRepository | superadmin-libraries-overview-runtime.factory.ts -> superadmin-libraries-overview-library-update-request.dto.ts

import { InternalServerErrorException } from '@nestjs/common';

import { z } from 'zod';

import { uuid } from '@/core/database/database-policy.js';
import { snapshotLibraryDraft } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

import type { LibraryDraft } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

const settings = z.object({
  adminPanelEnabled: z.boolean().optional(),
  managerModules: z.object({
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
  }).strict().optional(),
}).strict().refine(value => value.adminPanelEnabled !== undefined || value.managerModules !== undefined);
const lifecycle = z.object({ status: z.enum(['Active','Maintenance']) }).strict();

export type DirectoryCommand =
  | { kind: 'create'; draft: LibraryDraft }
  | { kind: 'replace'; id: string; revision: number; draft: LibraryDraft }
  | { kind: 'status'; id: string; revision: number; status: 'ACTIVE' | 'MAINTENANCE' }
  | { kind: 'settings'; id: string; revision: number; settings: z.infer<typeof settings> };

export function parseDirectoryCommand(kind: DirectoryCommand['kind'], id: string | undefined, match: unknown, body: unknown): DirectoryCommand {
  if (kind === 'create') return { kind, draft: snapshotLibraryDraft(body) };
  if (!uuid(id) || typeof match !== 'string' || !/^"(0|[1-9][0-9]{0,9})"$/.test(match)) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  const revision = Number(match.slice(1,-1));
  if (revision >= 2147483647) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  const target = { id: id.toLowerCase(), revision };
  if (kind === 'replace') return { kind, ...target, draft: snapshotLibraryDraft(body) };
  if (kind === 'status') {
    const parsed = lifecycle.safeParse(body);
    if (!parsed.success) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
    return { kind, ...target, status: parsed.data.status === 'Active' ? 'ACTIVE' : 'MAINTENANCE' };
  }
  const parsed = settings.safeParse(body);
  if (!parsed.success) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  return { kind, ...target, settings: parsed.data };
}
