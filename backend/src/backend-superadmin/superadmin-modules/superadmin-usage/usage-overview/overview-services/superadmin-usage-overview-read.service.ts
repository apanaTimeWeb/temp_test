// RESPONSIBILITY: Authorize tenant scope and compose read-only resource snapshots; no invented telemetry.
// FLOW: controller/service callers -> SuperadminUsageOverviewReadService -> UsageSnapshotPort

import { InternalServerErrorException } from '@nestjs/common';

import {projectUsage,resourceKeys,type ResourceKey,type MetricSnapshot,type MetricResult} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-domain/superadmin-usage-overview-metric.domain.js';

type MetricContract={unit:string;windowKey:string};
export interface UsageReadScope {libraryId:string;planId:string;expected:Readonly<Partial<Record<ResourceKey,MetricContract>>>}
export interface UsageSnapshotPort {
  authorize(libraryId:string):Promise<UsageReadScope|null>;
  read(scope:Readonly<UsageReadScope>,resource:ResourceKey):Promise<readonly MetricSnapshot[]>;
}
const nonblank=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
/**
 * superadmin-usage-overview-read.service implementation.
 */
export class SuperadminUsageOverviewReadService {
  constructor(private readonly port:UsageSnapshotPort,private readonly clock:()=>Date,private readonly maxAgeMs:number) {}
  /**
   * @description Executes read operation.
   * @returns Promise resolving to the operation result.
   */
  async read(libraryId:string):Promise<MetricResult[]> {
    if(!nonblank(libraryId)||!Number.isSafeInteger(this.maxAgeMs)||this.maxAgeMs<0) throw new InternalServerErrorException('USAGE_SCOPE_INVALID');
    const authorized=await this.port.authorize(libraryId);
    const planId=authorized?.planId, contracts=authorized?.expected;
    if(!authorized||authorized.libraryId!==libraryId||!nonblank(planId)||!contracts||typeof contracts!=='object'||Array.isArray(contracts)) throw new InternalServerErrorException('USAGE_SCOPE_FORBIDDEN');
    const expected=Object.freeze(Object.fromEntries(resourceKeys.flatMap(k=>{
      const c=Object.hasOwn(contracts,k)?contracts[k]:undefined;
      const unit=c?.unit,windowKey=c?.windowKey;
      return nonblank(unit)&&nonblank(windowKey)?[[k,Object.freeze({unit,windowKey})]]:[];
    }))) as UsageReadScope['expected'];
    const scope=Object.freeze({libraryId,planId,expected});
    const snapshots:MetricSnapshot[]=[];
    // Bound to twelve sequential owner reads; failed or ambiguous sources are unavailable, never zero.
    for(const resource of resourceKeys) {
      if(!expected[resource]) continue;
      let rows:readonly MetricSnapshot[];
      try {rows=await this.port.read(scope,resource);} catch {continue;}
      if(!Array.isArray(rows)) throw new InternalServerErrorException('USAGE_SOURCE_SCOPE_MISMATCH');
      const count=rows.length;
      let captured:MetricSnapshot|undefined;
      for(let i=0;i<count;i++){
        const row=rows[i];
        if(!row||typeof row!=='object') throw new InternalServerErrorException('USAGE_SOURCE_SCOPE_MISMATCH');
        const {libraryId,planId,resource:rowResource,unit,current,limit,windowKey,observedAt,sourceRevision}=row;
        if(libraryId!==scope.libraryId||planId!==scope.planId||rowResource!==resource) throw new InternalServerErrorException('USAGE_SOURCE_SCOPE_MISMATCH');
        if(count!==1||!nonblank(unit)||!nonblank(windowKey)||!nonblank(sourceRevision)||typeof current!=='string'||typeof limit!=='string'||!(observedAt instanceof Date)) continue;
        // Copy the Date's value, not the host's mutable Date reference, before the next await.
        captured=Object.freeze({libraryId,planId,resource,unit,current,limit,windowKey,observedAt:new Date(Date.prototype.getTime.call(observedAt)),sourceRevision});
      }
      if(captured) snapshots.push(captured);
    }
    return projectUsage({...scope,now:this.clock(),maxAgeMs:this.maxAgeMs,snapshots});
  }
}
