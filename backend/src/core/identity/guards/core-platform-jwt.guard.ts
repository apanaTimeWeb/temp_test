// RESPONSIBILITY: NestJS guard for the candidate platform API; never trusts client actor or role fields.
import {Inject,Injectable,type CanActivate,type ExecutionContext} from '@nestjs/common';
import type {VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {parseBearer} from '@/core/http/services/core-platform-request.service.js';
import {uuid} from '@/core/database/database-policy.js';
export const PLATFORM_IDENTITY=Symbol('PLATFORM_IDENTITY');
@Injectable()
export class CorePlatformJwtGuard implements CanActivate {
 constructor(@Inject(PLATFORM_IDENTITY) private readonly identity:VerifiedPlatformIdentityPort){}
 async canActivate(context:ExecutionContext):Promise<boolean>{
  const req=context.switchToHttp().getRequest<{headers:{authorization?:unknown}}>();
  try{const token=parseBearer(req.headers.authorization),claims=await this.identity.verifyAccessToken(token);const x=claims as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};if(!uuid(x?.actorId)||!uuid(x?.sessionId)||typeof x.expiresAtMs!=='number'||!Number.isSafeInteger(x.expiresAtMs)||x.expiresAtMs<=Date.now())throw Error('AUTH.TOKEN.INVALID');return true;}catch{throw Error('AUTH.TOKEN.INVALID');}
 }
}
