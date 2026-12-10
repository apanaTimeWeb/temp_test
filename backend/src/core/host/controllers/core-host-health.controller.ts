// RESPONSIBILITY: Minimal non-sensitive health endpoints for the local candidate host.
import {Controller,Get,Inject,Res} from '@nestjs/common';
import {newRequestId} from '@/core/http/services/core-platform-request.service.js';
import {apiFailure} from '@/core/http/services/core-api-error.service.js';
import {CoreHostReadinessService} from '@/core/host/services/core-host-readiness.service.js';
interface HealthResponse{setHeader(name:string,value:string):void;status(code:number):{json(body:unknown):void}}
@Controller('health')
export class CoreHostHealthController {
 constructor(@Inject(CoreHostReadinessService) private readonly probe:CoreHostReadinessService){}
 private send(res:HealthResponse,ready:boolean):void{const requestId=newRequestId();res.setHeader('Cache-Control','no-store');res.setHeader('X-Request-Id',requestId);if(!ready){const body=apiFailure(Error('RATE_LIMIT.BACKEND.UNAVAILABLE'),requestId);res.status(body.statusCode).json(body);return;}res.status(200).json({success:true,message:'OK',data:{status:'ok'},requestId,statusCode:200});}
 @Get('live') live(@Res() res:HealthResponse):void{this.send(res,true);}
 @Get('ready') async ready(@Res() res:HealthResponse):Promise<void>{this.send(res,(await this.probe.check()).ready);}
 // Deep probe is restricted to loopback with the entire candidate host. No dependency details exposed.
 @Get('deep') async deep(@Res() res:HealthResponse):Promise<void>{this.send(res,(await this.probe.check()).ready);}
}
