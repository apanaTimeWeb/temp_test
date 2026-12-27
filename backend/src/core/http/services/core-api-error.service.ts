// RESPONSIBILITY: Closed error-code mapping; never return raw SQL, driver messages or secrets.
import type {ApiFailure} from '@/core/types/api-response.types.js';
const validation=new Set(['VALIDATION.DTO.FAILED','LIBRARY.DRAFT.INVALID','PLANS.TRANSPORT.INVALID','PROMOTIONS.TRANSPORT.INVALID','PLANS.DRAFT.INVALID','PROMOTIONS.DRAFT.INVALID','PLANS.ID.INVALID','PROMOTIONS.ID.INVALID','PLANS.COMMAND.INVALID','PROMOTIONS.COMMAND.INVALID','IDEMPOTENCY.INPUT_INVALID','PLANS.PAGE.INVALID','PROMOTIONS.PAGE.INVALID','PLANS.WRITE.INPUT_INVALID','PROMOTIONS.WRITE.INPUT_INVALID','PLANS.ACTIVATION.INVALID','PROMOTIONS.ACTIVATION.INVALID']);
const forbidden=new Set(['AUTH.ACCESS.FORBIDDEN','LIBRARY.FORBIDDEN','AUTH.PLATFORM.FORBIDDEN','PLANS.QUERY.FORBIDDEN','PROMOTIONS.QUERY.FORBIDDEN','PLANS.READ.FORBIDDEN','PROMOTIONS.READ.FORBIDDEN','IDEMPOTENCY.AUTHORIZATION_REQUIRED','PLANS.COMMAND.FORBIDDEN','PROMOTIONS.COMMAND.FORBIDDEN']);
const conflict=new Set(['HTTP.RESOURCE.CONFLICT','PLANS.REVISION.CONFLICT','PROMOTIONS.REVISION.CONFLICT','PROMOTIONS.CODE.CONFLICT','IDEMPOTENCY.KEY.PAYLOAD_MISMATCH','IDEMPOTENCY.LEASE.BUSY','IDEMPOTENCY.REPLAY_FORMAT_MISMATCH','IDEMPOTENCY.IN_PROGRESS_OR_UNKNOWN','PLANS.COMMAND.POLICY_DENIED','PROMOTIONS.COMMAND.POLICY_DENIED','PLANS.REVISION.EXHAUSTED','PROMOTIONS.REVISION.EXHAUSTED','IDEMPOTENCY.FINGERPRINT_CONFLICT']);
export function apiFailure(error:unknown,requestId:string):ApiFailure{
 const code=error instanceof Error?error.message:'';
 let statusCode=500,category='INTERNAL_ERROR',errorCode='SYSTEM.REQUEST.FAILED',message='Request could not be completed';
 if(validation.has(code)){statusCode=400;category='VALIDATION_ERROR';errorCode='VALIDATION.DTO.FAILED';message='Invalid request';}
 else if(code==='AUTH.TOKEN.INVALID'||code==='AUTH.PLATFORM.SESSION_INVALID'){statusCode=401;category='UNAUTHORIZED';errorCode='AUTH.TOKEN.INVALID';message='Authentication required';}
 else if(forbidden.has(code)){statusCode=403;category='FORBIDDEN';errorCode='AUTH.ACCESS.FORBIDDEN';message='Access denied';}
 else if(code==='HTTP.RESOURCE.NOT_FOUND'||code==='PLANS.RESOURCE.NOT_FOUND'||code==='LIBRARY.RESOURCE.NOT_FOUND'){statusCode=404;category='NOT_FOUND';errorCode=code;message='Resource not found';}
 else if(['LIBRARY.MUTATION.CONFLICT','LIBRARY.DRAFT.CONFLICT','LIBRARY.DRAFT.PROVISIONING_EXISTS','LIBRARY.CODE.CONFLICT'].includes(code)){statusCode=409;category='CONFLICT';errorCode=code;message='Library update conflicts with current state';}
 else if(conflict.has(code)){
  statusCode=409;category='CONFLICT';
  if(code==='IDEMPOTENCY.KEY.PAYLOAD_MISMATCH'||code==='IDEMPOTENCY.FINGERPRINT_CONFLICT'){errorCode='IDEMPOTENCY.KEY.PAYLOAD_MISMATCH';message='Idempotency key was already used with a different payload';}
  else if(code==='IDEMPOTENCY.LEASE.BUSY'||code==='IDEMPOTENCY.IN_PROGRESS_OR_UNKNOWN'){errorCode='IDEMPOTENCY.REQUEST.IN_PROGRESS';message='A matching request is already in progress';}
  else if(code==='PLANS.REVISION.CONFLICT'||code==='PROMOTIONS.REVISION.CONFLICT'){errorCode=code;message='Record was updated by another session; refresh and retry';}
  else if(code==='PROMOTIONS.CODE.CONFLICT'){errorCode=code;message='Promotion code already exists';}
  else if(code==='PLANS.COMMAND.POLICY_DENIED'||code==='PROMOTIONS.COMMAND.POLICY_DENIED'){errorCode=code;message='Action conflicts with current policy or active references';}
  else if(code==='PLANS.REVISION.EXHAUSTED'||code==='PROMOTIONS.REVISION.EXHAUSTED'){errorCode=code;message='Record revision limit reached';}
  else {errorCode='HTTP.RESOURCE.CONFLICT';message='Request conflicts with current state';}
 }
 else if(code==='HTTP.BODY.TOO_LARGE'){statusCode=413;category='PAYLOAD_TOO_LARGE';errorCode=code;message='Request body too large';}
 else if(code==='RATE_LIMIT.REQUEST.EXCEEDED'){statusCode=429;category='TOO_MANY_REQUESTS';errorCode=code;message='Too many requests';}
 else if(code==='RATE_LIMIT.BACKEND.UNAVAILABLE'||code==='IDEMPOTENCY.LEASE.UNAVAILABLE'||code==='SYSTEM.DEPENDENCY.UNAVAILABLE'){statusCode=503;category='SERVICE_UNAVAILABLE';errorCode='SYSTEM.DEPENDENCY.UNAVAILABLE';message='Service temporarily unavailable';}
 return Object.freeze({success:false,message,data:null,error:category,errorCode,statusCode,requestId,...(statusCode===400?{validationErrors:Object.freeze([{field:'request',message:'Invalid request fields or headers'}])}:{})});
}
