// RESPONSIBILITY: Validate immutable log and outbox evidence without exposing raw payloads.
import {uuid} from '../../database/database-policy.ts';
import {isResourceChangeEvent,type ResourceChangeEventType} from '../../event-registry.constants.ts';
export interface ResourceChangeEvidence {readonly eventId:string;readonly eventType:ResourceChangeEventType;readonly aggregateId:string;readonly revision:number;readonly requestId:string}
function payload(value:unknown):value is {aggregateId:string;revision:number;requestId:string}{
 if(!value||typeof value!=='object'||Array.isArray(value)||Reflect.ownKeys(value).length!==3)return false;
 const p=value as Record<string,unknown>;
 return uuid(p.aggregateId)&&uuid(p.requestId)&&typeof p.revision==='number'&&Number.isInteger(p.revision)&&p.revision>=0&&p.revision<=2147483647;
}
export const resourceChangeColumns='o.id::text AS id,o.event_id::text AS event_id,o.event_type,o.aggregate_id::text AS aggregate_id,o.schema_version,o.payload,o.attempt_count,e.payload AS log_payload,e.event_type AS log_type,e.aggregate_id::text AS log_aggregate,e.aggregate_type AS log_aggregate_type,e.schema_version AS log_version,e.library_id';
export function readResourceChangeEvidence(row:Record<string,unknown>):Readonly<ResourceChangeEvidence>|null{
 const p=row.payload,log=row.log_payload,type=row.event_type;
 if(!isResourceChangeEvent(type)||!uuid(row.event_id)||!uuid(row.aggregate_id)||row.schema_version!==1||row.log_type!==type||row.log_aggregate!==row.aggregate_id||row.log_aggregate_type!==type.split('.')[1]||row.log_version!==1||row.library_id!==null||!payload(p)||!payload(log))return null;
 if(p.aggregateId!==row.aggregate_id||p.aggregateId!==log.aggregateId||p.revision!==log.revision||p.requestId!==log.requestId||(type.endsWith('.CREATED')?p.revision!==0:p.revision<=0))return null;
 return Object.freeze({eventId:row.event_id,eventType:type,aggregateId:row.aggregate_id,revision:p.revision,requestId:p.requestId});
}
