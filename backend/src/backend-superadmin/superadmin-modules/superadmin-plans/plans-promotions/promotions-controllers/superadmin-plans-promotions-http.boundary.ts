// RESPONSIBILITY: Candidate HTTP boundary for owner-local Promotions queries (filtered list + summary + plan-options) and mutations (create, replace, soft-delete).
// FLOW: QueryController | CommandController -> HttpBoundary

import { HttpStatus, InternalServerErrorException } from '@nestjs/common';

import { apiFailure } from '@/core/http/services/core-api-error.service.js';
import { CorePlatformRequestService, newRequestId } from '@/core/http/services/core-platform-request.service.js';
import { parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { uuid, type PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import { parsePromotionIfMatch, parsePromotionWireDraft } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-transport.domain.js';
import { mapPromotionSnapshotToDomain } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-promotion.mapper.js';
import { mapPromotionsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-rag.mapper.js';
import {
  normalizeLegacyActiveFilter,
  normalizePromoSearch,
  normalizePromoStatusFilter,
  type PromoStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-summary.helpers.js';

import type { ApiResponse } from '@/core/types/api-response.types.js';
import type { SuperadminPlansPromotionsActivationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-activation.service.js';
import type { SuperadminPlansPromotionsQueryActivationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-query-activation.service.js';

interface Headers { readonly authorization: unknown; readonly peerIp: unknown; readonly idempotencyKey?: unknown; readonly ifMatch?: unknown; }
interface HttpResult { readonly statusCode: number; readonly headers: Readonly<Record<string, string>>; readonly body: ApiResponse<unknown>; }
const headerKey = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type QueriesPort = Pick<SuperadminPlansPromotionsQueryActivationService, 'listPage' | 'detail'> &
  Partial<Pick<SuperadminPlansPromotionsQueryActivationService, 'detailWithUsage' | 'listPlanOptions'>>;
type CommandsPort = Pick<SuperadminPlansPromotionsActivationService, 'create' | 'replace'> &
  Partial<Pick<SuperadminPlansPromotionsActivationService, 'remove'>>;

export class SuperadminPlansPromotionsHttpBoundary {
  constructor(
    private readonly request: CorePlatformRequestService,
    private readonly queries: QueriesPort,
    private readonly commands: CommandsPort,
  ) {}

  private async handle(
    headers: Headers,
    tier: 'read' | 'write',
    work: (context: Awaited<ReturnType<CorePlatformRequestService['authenticate']>>) => Promise<HttpResult>,
  ): Promise<HttpResult> {
    const requestId = newRequestId();
    try {
      const context = await this.request.authenticate(headers.authorization, headers.peerIp, requestId, tier);
      return await work(context);
    } catch (error) {
      const body = apiFailure(error, requestId);
      return Object.freeze({ statusCode: body.statusCode, headers: Object.freeze({ 'Cache-Control': 'no-store', 'X-Request-Id': requestId }), body });
    }
  }

  async list(headers: Headers, query: unknown = {}): Promise<HttpResult> {
    return this.handle(headers, 'read', async (context): Promise<HttpResult> => {
      if (!query || typeof query !== 'object' || Array.isArray(query) || ![Object.prototype, null].includes(Object.getPrototypeOf(query))) {
        throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
      }
      const pageInput: Record<string, unknown> = {};
      let format: 'json' | 'rag' = 'json';
      let search: string | null = null;
      let status: PromoStatusFilter | null | undefined;
      let legacyStatus: PromoStatusFilter | null | undefined;
      for (const key of Reflect.ownKeys(query)) {
        const descriptor = Object.getOwnPropertyDescriptor(query, key);
        if (!descriptor || !('value' in descriptor)) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
        if (key === 'format') {
          if (descriptor.value !== 'json' && descriptor.value !== 'rag') throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
          format = descriptor.value;
        } else if (key === 'page' || key === 'limit') pageInput[key] = descriptor.value;
        else if (key === 'search') search = normalizePromoSearch(descriptor.value);
        else if (key === 'status') status = normalizePromoStatusFilter(descriptor.value);
        else if (key === 'active') legacyStatus = normalizeLegacyActiveFilter(descriptor.value);
        else throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
      }
      if (status !== undefined && legacyStatus !== undefined && status !== legacyStatus) {
        throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
      }
      const resolvedStatus = status !== undefined ? status : (legacyStatus ?? null);
      const f = parseNumberedPage(pageInput);
      const page = await this.queries.listPage(context, {
        page: f.page,
        limit: f.limit,
        ...(search !== null ? { search } : {}),
        ...(resolvedStatus !== null ? { status: resolvedStatus } : {}),
      });
      if (format === 'rag') {
        const markdown = mapPromotionsToRagMarkdown(page.items.map((item) => mapPromotionSnapshotToDomain(item, item.usesCount ?? 0)));
        return { statusCode: HttpStatus.OK, headers: { 'Cache-Control': 'no-store', 'X-Request-Id': context.requestId, 'X-Content-Format': 'rag-markdown' }, body: { success: true, message: 'OK', data: markdown, meta: page.meta, requestId: context.requestId, statusCode: HttpStatus.OK } };
      }
      const responseBody = {
        success: true as const,
        message: 'OK',
        data: page.items,
        meta: page.meta,
        ...(page.summary ? { summary: page.summary } : {}),
        requestId: context.requestId,
        statusCode: HttpStatus.OK,
      };
      return { statusCode: HttpStatus.OK, headers: { 'Cache-Control': 'no-store', 'X-Request-Id': context.requestId }, body: responseBody };
    });
  }

  async planOptions(headers: Headers): Promise<HttpResult> {
    return this.handle(headers, 'read', async (context) => {
      if (typeof this.queries.listPlanOptions !== 'function') throw new InternalServerErrorException('SYSTEM.RESPONSE.INVALID');
      const items = await this.queries.listPlanOptions(context);
      return { statusCode: HttpStatus.OK, headers: { 'Cache-Control': 'no-store', 'X-Request-Id': context.requestId }, body: { success: true, message: 'OK', data: items, requestId: context.requestId, statusCode: HttpStatus.OK } };
    });
  }

  async detail(headers: Headers, id: unknown): Promise<HttpResult> {
    return this.handle(headers, 'read', async (context) => {
      if (!uuid(id)) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
      const row = typeof this.queries.detailWithUsage === 'function' ? await this.queries.detailWithUsage(context, id) : await this.queries.detail(context, id);
      if (row === null) throw new InternalServerErrorException('PLANS.RESOURCE.NOT_FOUND');
      return { statusCode: HttpStatus.OK, headers: { 'Cache-Control': 'no-store', 'X-Request-Id': context.requestId, ETag: '"' + row.revision + '"' }, body: { success: true, message: 'OK', data: row, requestId: context.requestId, statusCode: HttpStatus.OK } };
    });
  }

  async create(headers: Headers, input: unknown): Promise<HttpResult> { return this.mutation(headers, null, input); }
  async replace(headers: Headers, id: unknown, input: unknown): Promise<HttpResult> { return this.mutation(headers, id, input, true); }

  async remove(headers: Headers, id: unknown): Promise<HttpResult> {
    return this.handle(headers, 'write', async (context) => {
      const key = headers.idempotencyKey;
      if (typeof key !== 'string' || !headerKey.test(key) || !uuid(id) || typeof this.commands.remove !== 'function') {
        throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
      }
      parsePromotionIfMatch(headers.ifMatch);
      const result = await this.commands.remove(context, id, headers.ifMatch, key);
      const body = result.value.body as unknown as ApiResponse<{ id: string; revision: number; deleted: boolean }>;
      if (!body.success || !uuid(body.requestId) || typeof body.data?.revision !== 'number') {
        throw new InternalServerErrorException('SYSTEM.RESPONSE.INVALID');
      }
      return { statusCode: result.value.statusCode, headers: { 'Cache-Control': 'no-store', 'X-Request-Id': body.requestId, ETag: '"' + body.data.revision + '"', ...(result.cacheHeader ? { 'X-Cache': result.cacheHeader } : {}) }, body };
    });
  }

  private async mutation(headers: Headers, id: unknown, input: unknown, replace = false): Promise<HttpResult> {
    return this.handle(headers, 'write', async (context) => {
      const key = headers.idempotencyKey;
      if (typeof key !== 'string' || !headerKey.test(key)) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
      if (replace) { if (!uuid(id)) throw new InternalServerErrorException('VALIDATION.DTO.FAILED'); parsePromotionIfMatch(headers.ifMatch); }
      else if (headers.ifMatch !== undefined) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
      parsePromotionWireDraft(input);
      const result = replace ? await this.commands.replace(context, id, headers.ifMatch, key, input) : await this.commands.create(context, key, input);
      const body = result.value.body as unknown as ApiResponse<PromotionSnapshot>;
      if (!body.success || !uuid(body.requestId) || body.statusCode !== result.value.statusCode || typeof body.data?.revision !== 'number' || (result.replayed ? result.cacheHeader !== 'IDEMPOTENCY_HIT' : result.cacheHeader !== null)) {
        throw new InternalServerErrorException('SYSTEM.RESPONSE.INVALID');
      }
      return { statusCode: result.value.statusCode, headers: { 'Cache-Control': 'no-store', 'X-Request-Id': body.requestId, ETag: '"' + body.data.revision + '"', ...(result.cacheHeader ? { 'X-Cache': result.cacheHeader } : {}) }, body };
    });
  }
}
