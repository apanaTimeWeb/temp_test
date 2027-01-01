// RESPONSIBILITY: Validate and normalize POST /api/v1/superadmin/libraries/directory/:id/admin-account payloads (username optional, auto-derived from email).
// FLOW: LibraryDirectoryCommandController -> superadmin-libraries-overview-admin-account-request.dto.ts -> LibraryOperations

import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

const AdminAccountCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  username: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(2).max(64).regex(/^[a-zA-Z0-9_.-]+$/).optional(),
  ),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(20).optional(),
  password: z.string().min(12).max(128).optional(),
});

export type LibraryAdminAccountCreateInput = z.infer<typeof AdminAccountCreateSchema>;

export function parseLibraryAdminAccountCreateInput(raw: unknown): LibraryAdminAccountCreateInput {
  const parsed = AdminAccountCreateSchema.safeParse(raw);
  if (!parsed.success) {
    throw new BadRequestException('VALIDATION.DTO.FAILED');
  }
  return parsed.data;
}
