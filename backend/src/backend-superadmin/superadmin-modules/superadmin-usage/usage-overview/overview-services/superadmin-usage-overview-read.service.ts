// RESPONSIBILITY: Authorize tenant scope and compose read-only resource snapshots; no invented telemetry.
import {projectUsage,resourceKeys,type ResourceKey,type MetricSnapshot,type MetricResult} from '../overview-domain/superadmin-usage-overview-metric.domain.ts';
type MetricContract={unit:string;windowKey:string};
export interface UsageReadScope {libraryId:string;planId:string;expected:Readonly<Partial<Record<ResourceKey,MetricContract>>>}
export interface UsageSnapshotPort {
  authorize(libraryId:string):Promise<UsageReadScope|null>;
  read(scope:Readonly<UsageReadScope>,resource:ResourceKey):Promise<readonly MetricSnapshot[]>;
}
export class SuperadminUsageOverviewReadService {
  constructor(private readonly port:UsageSnapshotPort,private readonly clock:()=>Date,private readonly maxAgeMs:number) {}
  async read(libraryId:string):Promise<MetricResult[]> {
    if(!libraryId||!Number.isSafeInteger(this.maxAgeMs)||this.maxAgeMs<0) throw Error('USAGE_SCOPE_INVALID');
    const authorized=await this.port.authorize(libraryId);
    if(!authorized||authorized.libraryId!==libraryId||!authorized.planId) throw Error('USAGE_SCOPE_FORBIDDEN');
    const expected=Object.freeze(Object.fromEntries(resourceKeys.flatMap(k=>{
      const c=authorized.expected[k];return c?[ [k,Object.freeze({unit:c.unit,windowKey:c.windowKey})] ]:[];
    }))) as UsageReadScope['expected'];
    const scope=Object.freeze({libraryId,planId:authorized.planId,expected});
    const snapshots:MetricSnapshot[]=[];
    // Bound to twelve sequential owner reads; failed sources are unavailable, never zero.
    for(const resource of resourceKeys) {
      if(!expected[resource]?.unit||!expected[resource]?.windowKey) continue;
      let rows:readonly MetricSnapshot[];
      try {rows=await this.port.read(scope,resource);} catch {continue;}
      if(!Array.isArray(rows)||rows.some(row=>row.libraryId!==scope.libraryId||row.planId!==scope.planId||row.resource!==resource)) throw Error('USAGE_SOURCE_SCOPE_MISMATCH');
      snapshots.push(...rows);
    }
    return projectUsage({...scope,now:this.clock(),maxAgeMs:this.maxAgeMs,snapshots});
  }
}
