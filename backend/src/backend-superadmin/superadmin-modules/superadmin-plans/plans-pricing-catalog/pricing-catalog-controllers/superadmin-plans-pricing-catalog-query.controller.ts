// RESPONSIBILITY: Nest CQRS query routes; delegates all logic to the owner boundary.
// FLOW: HTTP request -> SuperadminPlansPricingCatalogQueryController -> SuperadminPlansPricingCatalogHttpBoundary -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Inject, Param, Query, Req, Res, UseFilters, UseGuards } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {CorePlatformJwtGuard} from '@/core/identity/guards/core-platform-jwt.guard.js';
import {CoreApiExceptionFilter} from '@/core/http/filters/core-api-exception.filter.js';

import {SuperadminPlansPricingCatalogHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-http.boundary.js';

type Request={headers:Record<string,unknown>;socket:{remoteAddress?:string}};
type Response={setHeader(name:string,value:string):void;status(code:number):{json(body:unknown):void;send(body:string):void}};
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - plans-pricing-catalog')
@Controller('api/v1/superadmin/plans/catalog')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminPlansPricingCatalogQueryController {
 constructor(@Inject(SuperadminPlansPricingCatalogHttpBoundary) private readonly boundary:SuperadminPlansPricingCatalogHttpBoundary){}
 @ApiOperation({ summary: 'GET plans-pricing-catalog (root)' })
 @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
 @ApiResponse({ status: 200, description: 'Pricing catalog plans listed.' })
 @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
 @ApiResponse({ status: 401, description: 'Unauthorized.' })
 @ApiResponse({ status: 403, description: 'Forbidden.' })
 @Get() async list(@Req() req:Request,@Query() query:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.list({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},query);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);const response=res.status(result.statusCode);if(typeof result.body==='string')response.send(result.body);else response.json(result.body);}
 @ApiOperation({ summary: 'GET plans-pricing-catalog (:id)' })
 @ApiResponse({ status: 200, description: 'Pricing catalog plan retrieved.' })
 @ApiResponse({ status: 401, description: 'Unauthorized.' })
 @ApiResponse({ status: 403, description: 'Forbidden.' })
 @ApiResponse({ status: 404, description: 'Plan not found.' })
 @Get(':id') async detail(@Req() req:Request,@Param('id') id:string,@Query() query:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.detail({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},id,query);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);const response=res.status(result.statusCode);if(typeof result.body==='string')response.send(result.body);else response.json(result.body);}
}
