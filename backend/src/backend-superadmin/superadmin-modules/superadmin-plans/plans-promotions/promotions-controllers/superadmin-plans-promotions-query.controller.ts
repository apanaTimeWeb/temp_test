// RESPONSIBILITY: Nest CQRS query routes; delegates all logic to the owner boundary.
// FLOW: HTTP request -> SuperadminPlansPromotionsQueryController -> SuperadminPlansPromotionsHttpBoundary -> response envelope

import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Inject, Param, Query, Req, Res, UseFilters, UseGuards } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {CorePlatformJwtGuard} from '@/core/identity/guards/core-platform-jwt.guard.js';
import {CoreApiExceptionFilter} from '@/core/http/filters/core-api-exception.filter.js';

import {SuperadminPlansPromotionsHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.js';

type Request={headers:Record<string,unknown>;socket:{remoteAddress?:string}};
type Response={setHeader(name:string,value:string):void;status(code:number):{json(body:unknown):void}};
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - plans-promotions')
@Controller('api/v1/superadmin/plans/promotions')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminPlansPromotionsQueryController {
 constructor(@Inject(SuperadminPlansPromotionsHttpBoundary) private readonly boundary:SuperadminPlansPromotionsHttpBoundary){}
 @ApiOperation({ summary: 'GET plans-promotions (root)' })
 @ApiQuery({ name: 'page', required: false, description: '1-based page number.' })
 @ApiQuery({ name: 'limit', required: false, description: 'Items per page (max 100).' })
 @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
 @ApiResponse({ status: HttpStatus.OK, description: 'Promotions listed.' })
 @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
 @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
 @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
 @Get() async list(@Req() req:Request,@Query() query:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.list({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},query);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
 @ApiOperation({ summary: 'GET plans-promotions (:id)' })
 @ApiParam({ name: 'id', description: 'Promotion UUID.' })
 @ApiResponse({ status: HttpStatus.OK, description: 'Promotion retrieved.' })
 @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid promotion ID.' })
 @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
 @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
 @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Promotion not found.' })
 @Get(':id') async detail(@Req() req:Request,@Param('id') id:string,@Res() res:Response):Promise<void>{const result=await this.boundary.detail({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},id);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
}
