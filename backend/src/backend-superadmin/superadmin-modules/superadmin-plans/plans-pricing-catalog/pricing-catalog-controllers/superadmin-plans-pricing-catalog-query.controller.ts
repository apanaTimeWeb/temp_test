// RESPONSIBILITY: Nest CQRS query routes; delegates all logic to the owner boundary.
// FLOW: HTTP request -> SuperadminPlansPricingCatalogQueryController -> SuperadminPlansPricingCatalogHttpBoundary -> response envelope

import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Inject, Param, Query, Req, Res, UseFilters, UseGuards } from '@nestjs/common';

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
 @ApiQuery({ name: 'page', required: false, description: '1-based page number.' })
 @ApiQuery({ name: 'limit', required: false, description: 'Items per page (max 100).' })
 @ApiQuery({ name: 'search', required: false, description: 'Search plans by name or tier (max 100 chars).' })
 @ApiQuery({ name: 'tierType', required: false, enum: ['ALL', 'Starter', 'Professional', 'Enterprise', 'Custom'] })
 @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
 @ApiResponse({ status: HttpStatus.OK, description: 'Pricing catalog plans listed.' })
 @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
 @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
 @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
 @Get() async list(@Req() req:Request,@Query() query:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.list({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},query);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);const response=res.status(result.statusCode);if(typeof result.body==='string')response.send(result.body);else response.json(result.body);}
 @ApiOperation({ summary: 'GET plans-pricing-catalog (:id)' })
 @ApiParam({ name: 'id', description: 'Pricing plan UUID.' })
 @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
 @ApiResponse({ status: HttpStatus.OK, description: 'Pricing catalog plan retrieved.' })
 @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid plan ID or query parameters.' })
 @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
 @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
 @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Plan not found.' })
 @Get(':id') async detail(@Req() req:Request,@Param('id') id:string,@Query() query:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.detail({authorization:req.headers.authorization,peerIp:req.socket.remoteAddress},id,query);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);const response=res.status(result.statusCode);if(typeof result.body==='string')response.send(result.body);else response.json(result.body);}
}
