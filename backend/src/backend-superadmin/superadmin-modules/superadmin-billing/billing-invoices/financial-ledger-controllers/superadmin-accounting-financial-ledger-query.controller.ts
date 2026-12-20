// RESPONSIBILITY: HTTP boundary of accounting-financial-ledger: serves GET /api/v1/superadmin/accounting/financial-ledger/journals; verifies the actor via guards and delegates to SuperadminAccountingFinancialLedgerQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminValidationPipe -> SuperadminAccountingFinancialLedgerQueryController -> SuperadminAccountingFinancialLedgerQueryService -> response envelope or RAG markdown

import { Controller, Get, HttpStatus, Query, Req, Res, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  Roles,
  UserRole,
} from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminAccountingFinancialLedgerRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/accounting-financial-ledger-mappers/superadmin-accounting-financial-ledger-rag.mapper.js';
import { SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-constants/superadmin-accounting-financial-ledger-constants.js';
import { SuperadminAccountingFinancialLedgerJournalsResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-dto/superadmin-accounting-financial-ledger-journals-response.dto.js';
import { SuperadminAccountingFinancialLedgerQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-dto/superadmin-accounting-financial-ledger-query.dto.js';
import {
  SuperadminAccountingFinancialLedgerQueryService,
  type ListJournalsResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-services/superadmin-accounting-financial-ledger-query.service.js';

interface HttpHeaderSetter {
  setHeader(name: string, value: string): void;
}

/**
 * Query controller for platform financial ledger journals.
 * Intent: Expose guarded, validated, paginated read access and RAG markdown projection.
 * Edge Cases: Emits `text/markdown; charset=utf-8` when `?format=rag` is requested.
 * Side Effects: None.
 * AI Notes: Thin HTTP boundary only (Rule 48).
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - accounting-financial-ledger')
@Controller([
  `api/v1/${SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ROUTE_PREFIX}`,
  SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ROUTE_PREFIX,
])
export class SuperadminAccountingFinancialLedgerQueryController {
  constructor(private readonly queryService: SuperadminAccountingFinancialLedgerQueryService) {}

  /**
   * @description Lists paginated platform financial ledger journals or returns a RAG markdown projection.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param query - Validated query DTO (libraryId, page, limit, format).
   * @param res - Optional passthrough response object for setting RAG Content-Type header.
   * @returns Paginated journal list result or markdown string when `?format=rag`.
   */
  @ApiOperation({ summary: 'GET accounting-financial-ledger (journals)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated platform financial ledger journals',
    type: SuperadminAccountingFinancialLedgerJournalsResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions' })
  @Get('journals')
  async listJournals(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminAccountingFinancialLedgerQueryDto,
    @Res({ passthrough: true }) res?: HttpHeaderSetter,
  ): Promise<ListJournalsResult | string> {
    const result = await this.queryService.listJournals(resolveVerifiedSuperadminActor(req), {
      libraryId: query?.libraryId,
      page: query?.page,
      limit: query?.limit,
    });

    if (query?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminAccountingFinancialLedgerRagMapper.toRagDocument(result.items).document;
    }

    return result;
  }
}
