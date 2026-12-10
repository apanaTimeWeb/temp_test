// RESPONSIBILITY: Request/response contract for users-directory (bulk whatsapp dispatch request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsersDirectoryBulkWhatsappDispatchService -> SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminUsersDirectoryBulkWhatsappDispatchSchema = z
  .object({
    userIds: z.array(z.string().trim().min(1)).min(1).max(200),
    message: z.string().trim().min(1).max(1000),
  })
  .strict();

export class SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto {
  @ApiProperty()
  declare userIds: string[];
  @ApiProperty()
  declare message: string;
}
