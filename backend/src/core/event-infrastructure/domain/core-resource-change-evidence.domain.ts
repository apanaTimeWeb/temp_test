// RESPONSIBILITY: Validate immutable log and outbox evidence without exposing raw payloads.
import {uuid} from '@/core/database/database-policy.js';
import {isResourceChangeEvent,isLibraryScopedResourceEvent,type ResourceChangeEventType} from '@/core/event-registry.constants.js';
export interface ResourceChangeEvidence {readonly eventId:string;readonly eventType:ResourceChangeEventType;readonly aggregateId:string;readonly revision:number;readonly requestId:string;readonly libraryId?:string}
function payload(value:unknown,library:unknown):value is {aggregateId:string;revision:number;requestId:string;libraryId?:string}{
 if(!value||typeof value!=='object'||Array.isArray(value)||Reflect.ownKeys(value).length!==(library===null?3:4))return false;
 const p=value as Record<string,unknown>;
 return (library===null?!Object.hasOwn(p,'libraryId'):p.libraryId===library)&&uuid(p.aggregateId)&&uuid(p.requestId)&&typeof p.revision==='number'&&Number.isInteger(p.revision)&&p.revision>=0&&p.revision<=2147483647;
}
export const resourceChangeColumns='o.id::text AS id,o.event_id::text AS event_id,o.event_type,o.aggregate_id::text AS aggregate_id,o.schema_version,o.payload,o.attempt_count,e.payload AS log_payload,e.event_type AS log_type,e.aggregate_id::text AS log_aggregate,e.aggregate_type AS log_aggregate_type,e.schema_version AS log_version,e.library_id';
export function readResourceChangeEvidence(row:Record<string,unknown>):Readonly<ResourceChangeEvidence>|null{
 const p=row.payload,log=row.log_payload,type=row.event_type;
 if(!isResourceChangeEvent(type)||!uuid(row.event_id)||!uuid(row.aggregate_id)||row.schema_version!==1||row.log_type!==type||row.log_aggregate!==row.aggregate_id||row.log_aggregate_type!==type.split('.')[1]||row.log_version!==1||(isLibraryScopedResourceEvent(type)?!uuid(row.library_id):row.library_id!==null)||!payload(p,row.library_id)||!payload(log,row.library_id))return null;
 if(((type.startsWith('LIBRARIES.LIBRARY.')||type.startsWith('LIBRARIES.PROVISIONING.'))&&row.library_id!==row.aggregate_id)||p.aggregateId!==row.aggregate_id||p.aggregateId!==log.aggregateId||p.revision!==log.revision||p.requestId!==log.requestId||(type.endsWith('.CREATED')?p.revision!==0:p.revision<=0))return null;
 return Object.freeze({eventId:row.event_id,eventType:type,aggregateId:row.aggregate_id,revision:p.revision,requestId:p.requestId,...(uuid(row.library_id)?{libraryId:row.library_id}:{})});
}
