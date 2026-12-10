import { ApiProperty } from '@nestjs/swagger';
// RESPONSIBILITY: Command response DTO for promotion create/update mutations (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-plans-promotions-command-response.dto.ts -> Canonical ApiSuccess envelope.

import type { SuperadminPlansPromotionsPromotionItemResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-dto/superadmin-plans-promotions-promotion-list-response.dto.js';

/**
 * Canonical command response envelope for `POST` and `PUT` on `/api/v1/superadmin/plans/promotions`.
 * Intent: Guarantee stable `ApiResponse<T>` envelope with `requestId` and incremented `revision`.
 * Edge Cases: Replayed idempotent requests preserve the original `requestId` and `statusCode`.
 * Side Effects: None.
 * AI Notes: Paired with `ETag` and `X-Cache` response headers at HTTP boundary.
 */
export class SuperadminPlansPromotionsCommandResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: SuperadminPlansPromotionsPromotionItemResponseDto;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
