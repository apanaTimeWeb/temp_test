// RESPONSIBILITY: Request/response contract for users-directory (bulk whatsapp dispatch request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsersDirectoryBulkWhatsappDispatchService -> SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto

import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsString, MaxLength, MinLength } from 'class-validator';
import { z } from 'zod';

export const SuperadminUsersDirectoryBulkWhatsappDispatchSchema = z
  .object({
    userIds: z.array(z.string().trim().min(1)).min(1).max(200),
    message: z.string().trim().min(1).max(1000),
  })
  .strict();

export class SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  declare userIds: string[];

  @ApiProperty({ maxLength: 1000 })
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  declare message: string;
}
