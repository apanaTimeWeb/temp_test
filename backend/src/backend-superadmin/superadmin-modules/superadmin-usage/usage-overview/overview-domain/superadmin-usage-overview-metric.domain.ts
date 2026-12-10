// RESPONSIBILITY: Read-only exact-integer usage projection; no quota enforcement or invented telemetry.
// FLOW: SuperadminUsageOverviewReadService -> superadmin-usage-overview-metric.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export const resourceKeys=['BRANCH','ADMIN','STAFF','MEMBER','STORAGE','FILE_UPLOAD','SMS','WHATSAPP','EMAIL','API','EXPORT','BACKUP'] as const;
export type ResourceKey=typeof resourceKeys[number];
export type Severity='NORMAL'|'WARNING_80'|'CRITICAL_90'|'EXCEEDED_100';
export interface MetricSnapshot {
  libraryId:string; planId:string; resource:ResourceKey; unit:string;
  current:string; limit:string; windowKey:string; observedAt:Date; sourceRevision:string;
}
export type MetricResult={resource:ResourceKey; state:'UNAVAILABLE'}|
  {resource:ResourceKey; state:'AVAILABLE'; current:string; limit:string; unit:string; severity:Severity; observedAt:Date; sourceRevision:string; windowKey:string};
const max=9223372036854775807n;
function quantity(value:unknown):bigint|null {
  if(typeof value!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(value)) return null;
  const n=BigInt(value);return n<=max?n:null;
}
export function metricSeverity(current:bigint,limit:bigint):Severity {
  if(current<0n||limit<0n) throw new InternalServerErrorException('INVALID_METRIC');
  if(limit===0n||current>=limit) return 'EXCEEDED_100';
  if(current*100n>=limit*90n) return 'CRITICAL_90';
  if(current*100n>=limit*80n) return 'WARNING_80';
  return 'NORMAL';
}
export function projectUsage(input:{libraryId:string;planId:string;now:Date;maxAgeMs:number;expected:Readonly<Partial<Record<ResourceKey,{unit:string;windowKey:string}>>>;snapshots:readonly MetricSnapshot[]}):MetricResult[] {
  const now=input.now.getTime();
  if(!input.libraryId||!input.planId||!Number.isFinite(now)||!Number.isSafeInteger(input.maxAgeMs)||input.maxAgeMs<0) throw new InternalServerErrorException('INVALID_PROJECTION_SCOPE');
  if(input.snapshots.some(s=>s.libraryId!==input.libraryId||s.planId!==input.planId||!resourceKeys.includes(s.resource))) throw new InternalServerErrorException('USAGE_SCOPE_MISMATCH');
  return resourceKeys.map(resource=>{
    const unavailable={resource,state:'UNAVAILABLE'} as const;
    const rows=input.snapshots.filter(s=>s.resource===resource), expected=input.expected[resource];
    if(rows.length!==1||!expected||!expected.unit||!expected.windowKey) return unavailable;
    const row=rows[0],observed=row.observedAt.getTime(),current=quantity(row.current),limit=quantity(row.limit);
    if(row.unit!==expected.unit||row.windowKey!==expected.windowKey||!row.sourceRevision||!Number.isFinite(observed)||observed>now||now-observed>input.maxAgeMs||current===null||limit===null) return unavailable;
    return {resource,state:'AVAILABLE',current:row.current,limit:row.limit,unit:row.unit,severity:metricSeverity(current,limit),observedAt:new Date(observed),sourceRevision:row.sourceRevision,windowKey:row.windowKey};
  });
}
