// RESPONSIBILITY: Nest CQRS query routes; delegates all logic to the owner boundary.
// FLOW: HTTP request -> SuperadminPlansPromotionsQueryController -> SuperadminPlansPromotionsHttpBoundary -> response envelope

import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Inject, Param, Query, Req, Res, UseFilters, UseGuards } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {CorePlatformJwtGuard} from '@/core/identity/guards/core-platform-jwt.guard.js';
import {CoreApiExceptionFilter} from '@/core/http/filters/core-api-exception.filter.js';

import {SuperadminPlansPromotionsHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.js';

type Request={headers:Record<string,unknown>;socket:{remoteAddress?:string}};
type Response={setHeader(name:string,value:string):void;status(code:number):{json(body:unknown):void}};
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - plans-promotions')
@Controller('api/v1/superadmin/plans/promotions')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminPlansPromotionsQueryController {
 constructor(@Inject(SuperadminPlansPromotionsHttpBoundary) private readonly boundary:SuperadminPlansPromotionsHttpBoundary){}
 @ApiOperation({ summary: 'GET plans-promotions (root)' })
 @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
 @Get() async list(@Req() req:Request,@Query() query:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.list({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},query);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
 @ApiOperation({ summary: 'GET plans-promotions (:id)' })
 @Get(':id') async detail(@Req() req:Request,@Param('id') id:string,@Res() res:Response):Promise<void>{const result=await this.boundary.detail({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},id);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
}
