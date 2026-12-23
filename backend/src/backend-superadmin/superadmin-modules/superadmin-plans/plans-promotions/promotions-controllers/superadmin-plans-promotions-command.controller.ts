// RESPONSIBILITY: Nest CQRS mutation routes (POST create, PUT replace, DELETE unused soft-delete); preserves durable status, headers, and body.
// FLOW: HTTP request -> SuperadminPlansPromotionsCommandController -> SuperadminPlansPromotionsHttpBoundary -> response envelope

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, HttpStatus, Inject, Param, Post, Put, Req, Res, UseFilters, UseGuards } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { CorePlatformJwtGuard } from '@/core/identity/guards/core-platform-jwt.guard.js';

import { SuperadminPlansPromotionsHttpBoundary } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.js';

type Request = { headers: Record<string, unknown>; socket: { remoteAddress?: string } };
type Response = { setHeader(name: string, value: string): void; status(code: number): { json(body: unknown): void } };
function headers(req: Request) {
  return { authorization: req.headers.authorization, peerIp: req.socket.remoteAddress, idempotencyKey: req.headers['idempotency-key'], ifMatch: req.headers['if-match'] };
}

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - plans-promotions')
@Controller('api/v1/superadmin/plans/promotions')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminPlansPromotionsCommandController {
  constructor(@Inject(SuperadminPlansPromotionsHttpBoundary) private readonly boundary: SuperadminPlansPromotionsHttpBoundary) {}

  @ApiOperation({ summary: 'POST plans-promotions (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Promotion created.' })
  @Post()
  async create(@Req() req: Request, @Body() body: unknown, @Res() res: Response): Promise<void> {
    const result = await this.boundary.create(headers(req), body);
    for (const [name, value] of Object.entries(result.headers)) res.setHeader(name, value);
    res.status(result.statusCode).json(result.body);
  }

  @ApiOperation({ summary: 'PUT plans-promotions (:id)' })
  @ApiParam({ name: 'id', description: 'Promotion UUID.' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4 idempotency key.' })
  @ApiHeader({ name: 'If-Match', required: true, description: 'Quoted integer revision, e.g. "0".' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Promotion replaced.' })
  @Put(':id')
  async replace(@Req() req: Request, @Param('id') id: string, @Body() body: unknown, @Res() res: Response): Promise<void> {
    const result = await this.boundary.replace(headers(req), id, body);
    for (const [name, value] of Object.entries(result.headers)) res.setHeader(name, value);
    res.status(result.statusCode).json(result.body);
  }

  @ApiOperation({ summary: 'DELETE plans-promotions (:id) — soft delete unused promotion' })
  @ApiParam({ name: 'id', description: 'Promotion UUID.' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4 idempotency key.' })
  @ApiHeader({ name: 'If-Match', required: true, description: 'Quoted integer revision, e.g. "0".' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Unused promotion soft-deleted.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Promotion has redemptions or revision conflict.' })
  @Delete(':id')
  async remove(@Req() req: Request, @Param('id') id: string, @Res() res: Response): Promise<void> {
    const result = await this.boundary.remove(headers(req), id);
    for (const [name, value] of Object.entries(result.headers)) res.setHeader(name, value);
    res.status(result.statusCode).json(result.body);
  }
}
