// RESPONSIBILITY: Redacted internal diagnostics projection; no log-store access or public DTO.
// FLOW: services/repositories -> superadmin-integrations-logs-safe-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

const uuid = (v:unknown):v is string => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
function field(row:unknown,key:string):unknown {
  if(!row||typeof row!=='object'||Array.isArray(row))throw new InternalServerErrorException('DIAGNOSTIC_METADATA_INVALID');
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d))throw new InternalServerErrorException('DIAGNOSTIC_METADATA_INVALID');
  return d.value;
}
export function projectDiagnosticMetadata(row:unknown) {
  const id=field(row,'id'),providerId=field(row,'providerId'),requestId=field(row,'requestId');
  const occurredAt=field(row,'occurredAt'),direction=field(row,'direction'),method=field(row,'method');
  const statusCode=field(row,'statusCode'),latencyMs=field(row,'latencyMs');
  if(!uuid(id)||(providerId!==null&&!uuid(providerId))||(requestId!==null&&!uuid(requestId)))throw new InternalServerErrorException('DIAGNOSTIC_ID_INVALID');
  if(typeof occurredAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(occurredAt)||!Number.isFinite(Date.parse(occurredAt))||new Date(occurredAt).toISOString()!==occurredAt)throw new InternalServerErrorException('DIAGNOSTIC_TIME_INVALID');
  if(direction!=='inbound'&&direction!=='outbound')throw new InternalServerErrorException('DIAGNOSTIC_DIRECTION_INVALID');
  if(method!=='GET'&&method!=='POST'&&method!=='PATCH'&&method!=='DELETE')throw new InternalServerErrorException('DIAGNOSTIC_METHOD_INVALID');
  if(statusCode!==null&&(typeof statusCode!=='number'||!Number.isInteger(statusCode)||statusCode<100||statusCode>599))throw new InternalServerErrorException('DIAGNOSTIC_STATUS_INVALID');
  if(latencyMs!==null&&(typeof latencyMs!=='number'||!Number.isInteger(latencyMs)||latencyMs<0||latencyMs>2147483647))throw new InternalServerErrorException('DIAGNOSTIC_LATENCY_INVALID');
  // No payload, free-form text, route/URL, credential, header or raw provider response is copied.
  return Object.freeze({id,providerId,requestId,occurredAt,direction,method,statusCode,latencyMs});
}
