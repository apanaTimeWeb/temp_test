// RESPONSIBILITY: HTTP boundary of libraries-overview: serves POST /superadmin/libraries/directory, PUT /superadmin/libraries/directory/:id, PUT /superadmin/libraries/directory/:id/status, PUT /superadmin/libraries/directory/:id/settings; verifies the actor via guards and delegates to CorePlatformRequestService, LibraryRuntime (no business logic or SQL).
// FLOW: HTTP request -> LibraryDirectoryCommandController -> CorePlatformRequestService | LibraryRuntime -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BadRequestException, Body, ConflictException, Controller, Delete, Header, HttpStatus, Inject, NotFoundException, Param, Post, Put, Req, Res, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { CorePlatformRequestService, newRequestId } from '@/core/http/services/core-platform-request.service.js';
import { CorePlatformJwtGuard } from '@/core/identity/guards/core-platform-jwt.guard.js';

import { parseDirectoryCommand, type DirectoryCommand } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-update-request.dto.js';

import type { LibraryRuntime } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-runtime.factory.js';

export const DIRECTORY_RUNTIME = Symbol('library-directory-runtime');
type Request = { headers: Record<string, string|undefined>; socket: { remoteAddress?: string } };
type Response = { setHeader(key: string,value: string): void };

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-overview')
@Controller('api/v1/superadmin/libraries/directory')
@UseGuards(CorePlatformJwtGuard)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
export class LibraryDirectoryCommandController {
  constructor(@Inject(CorePlatformRequestService) private readonly requests: CorePlatformRequestService,
    @Inject(DIRECTORY_RUNTIME) private readonly runtime: LibraryRuntime) {}

  private async execute(kind: DirectoryCommand['kind'], id: string|undefined, req: Request, body: unknown, res: Response) {
    const caller = await this.requests.authenticate(req.headers.authorization, req.socket.remoteAddress, newRequestId(), 'write');
    const primary = req.headers['idempotency-key'], alias = req.headers['x-idempotency-key'];
    if (primary && alias && primary !== alias) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const key = primary ?? alias;
    if (!key) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const command = parseDirectoryCommand(kind,id,req.headers['if-match'],body);
    const operations = await this.runtime.forRequest({token:caller.accessToken,ipAddress:caller.ipAddress,requestId:caller.requestId});
    try {
      const result = await operations.executeCommand(key,command);
      const envelope = result.value.body as {requestId:string;data:{revision:number}};
      res.setHeader('X-Request-Id',envelope.requestId);
      res.setHeader('ETag','"'+envelope.data.revision+'"');
      if(result.cacheHeader) res.setHeader('X-Cache',result.cacheHeader);
      return envelope;
    } catch(error) {
      const db = error as {code?:string;constraint?:string};
      if(db?.code==='23505' && db.constraint==='UQ_libraries_code') throw new ConflictException('LIBRARY.CODE.CONFLICT');
      throw error;
    }
  }

  @ApiOperation({ summary: 'POST libraries-overview (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Library created successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid library payload or idempotency key.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Library code already exists.' })
  @Post()
  @Header('Cache-Control','no-store')
  create(@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('create',undefined,req,body,res);
  }

  @ApiOperation({ summary: 'PUT libraries-overview (:id)' })
  @Put(':id')
  @Header('Cache-Control','no-store')
  replace(@Param('id') id: string,@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('replace',id,req,body,res);
  }

  @ApiOperation({ summary: 'PUT libraries-overview (:id/status)' })
  @Put(':id/status')
  @Header('Cache-Control','no-store')
  setStatus(@Param('id') id: string,@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('status',id,req,body,res);
  }

  @ApiOperation({ summary: 'PUT libraries-overview (:id/settings)' })
  @Put(':id/settings')
  @Header('Cache-Control','no-store')
  setSettings(@Param('id') id: string,@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('settings',id,req,body,res);
  }

  @ApiOperation({ summary: 'POST libraries-overview (:id/admin-account)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Main Library Admin account provisioned.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid admin payload or idempotency key.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Admin username or email already exists.' })
  @Post(':id/admin-account')
  @Header('Cache-Control','no-store')
  async createAdminAccount(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body: unknown,
    @Res({passthrough:true}) res: Response,
  ) {
    const caller = await this.requests.authenticate(req.headers.authorization, req.socket.remoteAddress, newRequestId(), 'write');
    const primary = req.headers['idempotency-key'], alias = req.headers['x-idempotency-key'];
    if (primary && alias && primary !== alias) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const key = primary ?? alias;
    if (!key) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const operations = await this.runtime.forRequest({ token: caller.accessToken, ipAddress: caller.ipAddress, requestId: caller.requestId });
    const receipt = await operations.createAdminAccount(id, key, body);
    res.setHeader('X-Request-Id', caller.requestId);
    return {
      success: true,
      message: 'Main Library Admin account provisioned',
      requestId: caller.requestId,
      data: receipt,
    };
  }

  @ApiOperation({ summary: 'POST libraries-overview (:id/impersonate)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Library impersonation audit session logged.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid impersonation payload or idempotency key.' })
  @Post(':id/impersonate')
  @Header('Cache-Control', 'no-store')
  async startImpersonation(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const caller = await this.requests.authenticate(req.headers.authorization, req.socket.remoteAddress, newRequestId(), 'write');
    const primary = req.headers['idempotency-key'], alias = req.headers['x-idempotency-key'];
    if (primary && alias && primary !== alias) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const key = primary ?? alias;
    if (!key) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const operations = await this.runtime.forRequest({ token: caller.accessToken, ipAddress: caller.ipAddress, requestId: caller.requestId });
    const receipt = await operations.startImpersonation(id, key, body);
    res.setHeader('X-Request-Id', caller.requestId);
    return {
      success: true,
      message: 'Impersonation session audit logged',
      requestId: caller.requestId,
      data: receipt,
    };
  }

  @ApiOperation({ summary: 'DELETE libraries-overview (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library soft-deleted cleanly.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid library id or idempotency key.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Library record not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Library revision conflict.' })
  @Delete(':id')
  @Header('Cache-Control', 'no-store')
  async remove(
    @Param('id') id: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const caller = await this.requests.authenticate(req.headers.authorization, req.socket.remoteAddress, newRequestId(), 'write');
    const primary = req.headers['idempotency-key'], alias = req.headers['x-idempotency-key'];
    if (primary && alias && primary !== alias) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const key = primary ?? alias;
    if (!key) throw new BadRequestException('VALIDATION.DTO.FAILED');
    const ifMatch = req.headers['if-match'];
    let expectedRevision: number | null = null;
    if (ifMatch !== undefined) {
      if (typeof ifMatch !== 'string' || !/^"(0|[1-9][0-9]{0,9})"$/.test(ifMatch)) {
        throw new BadRequestException('VALIDATION.DTO.FAILED');
      }
      expectedRevision = Number(ifMatch.slice(1, -1));
    }
    const operations = await this.runtime.forRequest({ token: caller.accessToken, ipAddress: caller.ipAddress, requestId: caller.requestId });
    try {
      const result = await operations.softDelete(id, key, expectedRevision);
      const envelope = result.value.body as { requestId: string; data: { revision: number } };
      res.setHeader('X-Request-Id', envelope.requestId);
      res.setHeader('ETag', '"' + envelope.data.revision + '"');
      if (result.cacheHeader) res.setHeader('X-Cache', result.cacheHeader);
      return envelope;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'LIBRARY.NOT_FOUND') throw new NotFoundException('LIBRARIES.RESOURCE.NOT_FOUND');
      if (msg === 'LIBRARY.MUTATION.CONFLICT') throw new ConflictException('LIBRARIES.LIBRARY.VERSION_CONFLICT');
      if (msg === 'LIBRARY.DELETE.INVALID') throw new BadRequestException('VALIDATION.DTO.FAILED');
      throw error;
    }
  }
}
