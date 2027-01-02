// RESPONSIBILITY: NestJS guard for the candidate platform API; never trusts client actor or role fields.
import {HttpException,Inject,Injectable,Optional,UnauthorizedException,type CanActivate,type ExecutionContext} from '@nestjs/common';
import {CoreAuthorizationContextService} from '@/core/authorization/services/core-authorization-context.service.js';
import type {VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {parseBearer} from '@/core/http/services/core-platform-request.service.js';
import {uuid} from '@/core/database/database-policy.js';
export const PLATFORM_IDENTITY=Symbol('PLATFORM_IDENTITY');
@Injectable()
export class CorePlatformJwtGuard implements CanActivate {
 constructor(
  @Inject(PLATFORM_IDENTITY) private readonly identity:VerifiedPlatformIdentityPort,
  @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?:CoreAuthorizationContextService,
 ){}
 async canActivate(context:ExecutionContext):Promise<boolean>{
  const req=context.switchToHttp().getRequest<{headers:{authorization?:unknown}}>();
  try{
   const token=parseBearer(req.headers.authorization),claims=await this.identity.verifyAccessToken(token);
   const x=claims as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
   if(!uuid(x?.actorId)||!uuid(x?.sessionId)||typeof x.expiresAtMs!=='number'||!Number.isSafeInteger(x.expiresAtMs)||x.expiresAtMs<=Date.now())throw new UnauthorizedException('AUTH.TOKEN.INVALID');
   if(this.authContext){
    await this.authContext.authorizeRequest({actorId:x.actorId,sessionId:x.sessionId,role:'SUPERADMIN'});
   }
   return true;
  }catch(err){
   if(err instanceof HttpException)throw err;
   throw new UnauthorizedException('AUTH.TOKEN.INVALID');
  }
 }
}
