// RESPONSIBILITY: Read-only CQRS Query controller for manager navigation shell supporting canonical JSON and ?format=rag projections (Rules 2, 48, 75, 83, 117).
// FLOW: HTTP GET -> JwtAuthGuard/RolesGuard -> ManagerNavigationShellQueryController -> ManagerNavigationShellService -> ApiSuccess | text/markdown

import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedBranchId } from '@/backend-manager/manager-core/manager-decorators/manager-branch-id.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerNavigationShellQueryDto } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-dto/manager-navigation-shell.dto.js';
import {
  mapManagerNavigationEntitlementsToRag,
  mapManagerNavigationNotificationsToRag,
  mapManagerNavigationProfileToRag,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-mappers/manager-navigation-shell-rag.mapper.js';
import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';

import type { Response } from 'express';
import type { ManagerNavigationRequestContext } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-domain/manager-navigation-shell.domain.js';
import type {
  ManagerNavigationNotificationItem,
  ManagerNavigationProfileData,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-dto/manager-navigation-shell.dto.js';
import type { PortalEntitlementSnapshot } from '@/core/feature-governance/core-feature-entitlement.types.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

// NOTE (U00-B02): Shell bootstrap endpoints (/notifications, /profile, /entitlements) intentionally omit
// CoreFeatureEntitlementGuard so locked/suspended/expired tenants can still fetch entitlements and render fallback UI.
@ApiTags('Manager Navigation - Shell')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/navigation')
export class ManagerNavigationShellQueryController {
  constructor(private readonly service: ManagerNavigationShellService) {}

  @Get('notifications')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List header notifications scoped to the active manager library and branch' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Up to 20 recent notifications (or markdown when format=rag)' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid tenant/actor context' })
  async listNotifications(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerNavigationRequestContext,
    @Query() query: ManagerNavigationShellQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiSuccess<ManagerNavigationNotificationItem[]> | string> {
    const scopedBranchId = resolveVerifiedBranchId(req, query.branchId);
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    const result = await this.service.listNotifications(libraryId, scopedBranchId, req.requestId, actorId);
    if (query.format === 'rag') {
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return mapManagerNavigationNotificationsToRag(result.data);
    }
    return result;
  }

  @Get('profile')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get authenticated manager header profile and active branch label' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated manager header profile (or redacted markdown when format=rag)' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid tenant/actor context' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile inactive or outside branch assignment scope' })
  async getHeaderProfile(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerNavigationRequestContext,
    @Query() query: ManagerNavigationShellQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiSuccess<ManagerNavigationProfileData> | string> {
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    const branchId = resolveVerifiedBranchId(req);
    const result = await this.service.getHeaderProfile(libraryId, actorId, branchId, req.requestId);
    if (query.format === 'rag') {
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return mapManagerNavigationProfileToRag(result.data);
    }
    return result;
  }

  @Get('profile/photo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stream authenticated manager profile photo bytes' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated manager profile photo binary bytes' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile photo not found' })
  async getHeaderProfilePhoto(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerNavigationRequestContext,
    @Res() res: Response,
  ): Promise<void> {
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    const branchId = resolveVerifiedBranchId(req);
    const file = await this.service.getHeaderProfilePhoto(libraryId, actorId, branchId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.buffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(file.buffer);
  }

  @Get('entitlements')
  @Header('Cache-Control', 'no-store')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get active manager portal feature/submodule entitlements for sidebar and route gating' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Manager portal entitlements returned (or markdown when format=rag)' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid tenant context' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Entitlement service unavailable' })
  async getEntitlements(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerNavigationRequestContext,
    @Query() query: ManagerNavigationShellQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiSuccess<Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>> | string> {
    const scopedBranchId = resolveVerifiedBranchId(req, query.branchId);
    const result = await this.service.getEntitlements(libraryId, scopedBranchId, req.requestId);
    if (query.format === 'rag') {
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return mapManagerNavigationEntitlementsToRag(result.data);
    }
    return result;
  }
}
