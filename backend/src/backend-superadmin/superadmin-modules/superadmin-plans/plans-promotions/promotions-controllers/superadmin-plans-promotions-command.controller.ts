// RESPONSIBILITY: Nest CQRS mutation routes; preserves durable status, headers and response body.
// FLOW: HTTP request -> SuperadminPlansPromotionsCommandController -> SuperadminPlansPromotionsHttpBoundary -> response envelope

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Inject, Param, Post, Put, Req, Res, UseFilters, UseGuards } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {CorePlatformJwtGuard} from '@/core/identity/guards/core-platform-jwt.guard.js';
import {CoreApiExceptionFilter} from '@/core/http/filters/core-api-exception.filter.js';

import {SuperadminPlansPromotionsHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.js';

type Request={headers:Record<string,unknown>;socket:{remoteAddress?:string}};
type Response={setHeader(name:string,value:string):void;status(code:number):{json(body:unknown):void}};
function headers(req:Request){return {authorization:req.headers.authorization,peerIp:req.socket.remoteAddress,idempotencyKey:req.headers['idempotency-key'],ifMatch:req.headers['if-match']};}
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - plans-promotions')
@Controller('api/v1/superadmin/plans/promotions')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminPlansPromotionsCommandController {
 constructor(@Inject(SuperadminPlansPromotionsHttpBoundary) private readonly boundary:SuperadminPlansPromotionsHttpBoundary){}
 @ApiOperation({ summary: 'POST plans-promotions (root)' })
 @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4 idempotency key.' })
 @ApiResponse({ status: HttpStatus.CREATED, description: 'Promotion created.' })
 @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or idempotency key.' })
 @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
 @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
 @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency conflict.' })
 @Post() async create(@Req() req:Request,@Body() body:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.create(headers(req),body);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
 @ApiOperation({ summary: 'PUT plans-promotions (:id)' })
 @ApiParam({ name: 'id', description: 'Promotion UUID.' })
 @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4 idempotency key.' })
 @ApiHeader({ name: 'If-Match', required: true, description: 'Quoted integer revision, e.g. "0".' })
 @ApiResponse({ status: HttpStatus.OK, description: 'Promotion replaced.' })
 @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload, idempotency key, or revision.' })
 @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
 @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
 @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Promotion not found.' })
 @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Revision or idempotency conflict.' })
 @Put(':id') async replace(@Req() req:Request,@Param('id') id:string,@Body() body:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.replace(headers(req),id,body);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
}
