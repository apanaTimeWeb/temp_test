// RESPONSIBILITY: Canonical sanitized errors from Nest guards and controller dispatch.
import {Catch,HttpException,Logger,type ArgumentsHost,type ExceptionFilter} from '@nestjs/common';
import {apiFailure} from '@/core/http/services/core-api-error.service.js';
import {newRequestId} from '@/core/http/services/core-platform-request.service.js';
@Catch()
export class CoreApiExceptionFilter implements ExceptionFilter {
 private readonly logger=new Logger('ExceptionFilter');
 catch(exception:unknown,host:ArgumentsHost):void{
  const response=host.switchToHttp().getResponse<{headersSent:boolean;status(code:number):{json(body:unknown):void};setHeader(name:string,value:string):void}>();
  if(response.headersSent)return;
  const requestId=newRequestId();let error=exception;
  if(exception instanceof HttpException){const status=exception.getStatus();error=new Error(status===400?'VALIDATION.DTO.FAILED':status===401?'AUTH.TOKEN.INVALID':status===403?'AUTH.PLATFORM.FORBIDDEN':status===404?'PLANS.RESOURCE.NOT_FOUND':status===409?'HTTP.RESOURCE.CONFLICT':status===429?'RATE_LIMIT.REQUEST.EXCEEDED':status===413?'HTTP.BODY.TOO_LARGE':'SYSTEM.REQUEST.FAILED');}
  const body=apiFailure(error,requestId);
  if(body.statusCode>=500){this.logger.error(`[${requestId}] ${exception instanceof Error?exception.message:String(exception)}`,exception instanceof Error?exception.stack:undefined);}
  response.setHeader('Cache-Control','no-store');response.setHeader('X-Request-Id',requestId);response.status(body.statusCode).json(body);
 }
}
