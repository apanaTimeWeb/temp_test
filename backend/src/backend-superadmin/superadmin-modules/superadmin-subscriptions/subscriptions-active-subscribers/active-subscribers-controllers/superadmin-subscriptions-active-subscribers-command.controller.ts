// RESPONSIBILITY: HTTP command boundary for subscriptions-active-subscribers (whatsapp-dispatch).
// FLOW: HTTP POST -> SuperadminSubscriptionsActiveSubscribersQueryCommandController -> BulkWhatsappDispatchService -> PostgreSQL

import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpStatus,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  Roles,
  UserRole,
} from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-active-subscribers')
@Controller([
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX}`,
])
export class SuperadminSubscriptionsActiveSubscribersQueryCommandController {
  constructor(
    private readonly bulkWhatsappService: SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService,
  ) {}

  private extractActor(req: {
    user?: Record<string, unknown>;
    headers?: Record<string, string | undefined>;
    ip?: string;
  }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({
    summary: 'Record bulk WhatsApp dispatch metadata batch for eligible active subscribers',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'UUID or unique key to prevent duplicate bulk dispatch batches.',
  })
  @ApiBody({ type: SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Bulk WhatsApp dispatch metadata batch recorded.',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid dispatch payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate batch conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Post('whatsapp-dispatch')
  dispatchWhatsapp(
    @Req()
    req: {
      user?: Record<string, unknown>;
      headers?: Record<string, string | undefined>;
      ip?: string;
    },
    @Body() body: unknown,
  ) {
    return this.bulkWhatsappService.execute(this.extractActor(req), body);
  }
}
