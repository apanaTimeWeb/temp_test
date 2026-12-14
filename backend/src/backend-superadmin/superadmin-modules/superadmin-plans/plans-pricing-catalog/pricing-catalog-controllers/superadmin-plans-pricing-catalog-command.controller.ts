// RESPONSIBILITY: Nest CQRS mutation routes; preserves durable status, headers and response body.
// FLOW: HTTP request -> SuperadminPlansPricingCatalogCommandController -> SuperadminPlansPricingCatalogHttpBoundary -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {Body,Controller,Inject,Param,Post,Put,Req,Res,UseGuards,UseFilters} from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {CorePlatformJwtGuard} from '@/core/identity/guards/core-platform-jwt.guard.js';
import {CoreApiExceptionFilter} from '@/core/http/filters/core-api-exception.filter.js';

import {SuperadminPlansPricingCatalogHttpBoundary} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-http.boundary.js';

type Request={headers:Record<string,unknown>;socket:{remoteAddress?:string}};
type Response={setHeader(name:string,value:string):void;status(code:number):{json(body:unknown):void}};
function headers(req:Request){return {authorization:req.headers.authorization,peerIp:req.socket.remoteAddress,idempotencyKey:req.headers['idempotency-key'],ifMatch:req.headers['if-match']};}
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - plans-pricing-catalog')
@Controller('api/v1/superadmin/plans/catalog')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminPlansPricingCatalogCommandController {
 constructor(@Inject(SuperadminPlansPricingCatalogHttpBoundary) private readonly boundary:SuperadminPlansPricingCatalogHttpBoundary){}
 @ApiOperation({ summary: 'POST plans-pricing-catalog (root)' })
 @ApiResponse({ status: 201, description: 'Pricing plan created.' })
 @ApiResponse({ status: 400, description: 'Invalid payload or idempotency key.' })
 @ApiResponse({ status: 401, description: 'Unauthorized.' })
 @ApiResponse({ status: 403, description: 'Forbidden.' })
 @ApiResponse({ status: 409, description: 'Idempotency conflict.' })
 @Post() async create(@Req() req:Request,@Body() body:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.create(headers(req),body);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
 @ApiOperation({ summary: 'PUT plans-pricing-catalog (:id)' })
 @ApiResponse({ status: 200, description: 'Pricing plan replaced.' })
 @ApiResponse({ status: 400, description: 'Invalid payload, idempotency key, or revision.' })
 @ApiResponse({ status: 401, description: 'Unauthorized.' })
 @ApiResponse({ status: 403, description: 'Forbidden.' })
 @ApiResponse({ status: 404, description: 'Plan not found.' })
 @ApiResponse({ status: 409, description: 'Revision or idempotency conflict.' })
 @Put(':id') async replace(@Req() req:Request,@Param('id') id:string,@Body() body:unknown,@Res() res:Response):Promise<void>{const result=await this.boundary.replace(headers(req),id,body);for(const [name,value] of Object.entries(result.headers))res.setHeader(name,value);res.status(result.statusCode).json(result.body);}
}
