// RESPONSIBILITY: HTTP query controller for subscriptions-overview.
// FLOW: HTTP GET -> SuperadminSubscriptionsOverviewQueryController -> List/Summary/History Services -> PostgreSQL

import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Query,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';

type OverviewReq = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | undefined>;
  ip?: string;
};

function parseOptionalAmount(raw?: string): number | undefined {
  if (raw === undefined || raw.trim() === '') return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.INVALID_AMOUNT');
  }
  return parsed;
}

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-overview')
@Controller([
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX}`,
])
export class SuperadminSubscriptionsOverviewQueryController {
  constructor(
    private readonly listQueryService: SuperadminSubscriptionsOverviewSubscriptionListQueryService,
    private readonly summaryQueryService: SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
    private readonly historyService: SuperadminSubscriptionsOverviewSubscriptionHistoryService,
  ) {}

  private extractActor(req: OverviewReq) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'List subscriptions with KPI summary or direct RAG document' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'cycle', required: false, type: String })
  @ApiQuery({ name: 'plan', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscriptions listed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get()
  list(@Req() req: OverviewReq, @Query() query: Record<string, unknown>, @Query('format') format?: string) {
    return this.listQueryService.execute(
      this.extractActor(req),
      format === 'rag' ? { ...query, format: 'rag' } : query,
    );
  }

  @ApiOperation({ summary: 'Get subscription KPI summary' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscription summary retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('summary')
  summary(@Req() req: OverviewReq) {
    return this.summaryQueryService.execute(this.extractActor(req));
  }

  @ApiOperation({ summary: 'List active SaaS plans for subscription creation' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Available SaaS plans retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('plans')
  plans(@Req() req: OverviewReq) {
    return this.listQueryService.listPlans(this.extractActor(req));
  }

  @ApiOperation({ summary: 'List registered libraries for subscription creation dropdown' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registered libraries retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('libraries')
  libraries(@Req() req: OverviewReq) {
    return this.listQueryService.listLibraries(this.extractActor(req));
  }

  @ApiOperation({ summary: 'Validate a SaaS promotion code and compute discount quote' })
  @ApiQuery({ name: 'code', required: true, type: String })
  @ApiQuery({ name: 'amount', required: false, type: Number })
  @ApiQuery({ name: 'planId', required: false, type: String })
  @ApiQuery({ name: 'currency', required: false, type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'SaaS promotion code validated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Promo code inactive, expired, exhausted, ineligible plan, currency mismatch, or invalid amount.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Promo code not found.' })
  @Get('promotions/validate')
  validatePromotion(
    @Req() req: OverviewReq,
    @Query('code') code?: string,
    @Query('amount') amount?: string,
    @Query('planId') planId?: string,
    @Query('currency') currency?: string,
  ) {
    return this.listQueryService.validatePromotion(this.extractActor(req), code ?? '', parseOptionalAmount(amount), planId, currency);
  }

  @ApiOperation({ summary: 'Get subscription detail by ID' })
  @ApiParam({ name: 'subscriptionId', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscription detail retrieved.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Subscription not found.' })
  @Get(':subscriptionId')
  detail(@Req() req: OverviewReq, @Param('subscriptionId') subscriptionId: string) {
    return this.listQueryService.findDetail(this.extractActor(req), subscriptionId);
  }

  @ApiOperation({ summary: 'Get subscription lifecycle history' })
  @ApiParam({ name: 'subscriptionId', type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscription history retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid limit query.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Subscription not found.' })
  @Get(':subscriptionId/history')
  history(@Req() req: OverviewReq, @Param('subscriptionId') subscriptionId: string, @Query('limit') limit?: string) {
    const parsedLimit = limit !== undefined && limit.trim() !== '' ? Number(limit) : 25;
    return this.historyService.execute(this.extractActor(req), { subscriptionId, limit: parsedLimit });
  }
}
