// RESPONSIBILITY: Enforce tenant/branch equality predicates and explicit soft-delete semantics for reads.
import {invariant,uuid} from '@/core/database/database-policy.js';
import {TenantContext} from '@/core/database/tenant-context.js';
import {DataSourceRouter,type ManagedDataSource} from '@/core/database/data-source-router.js';
export type Scalar=string|number|boolean;
export type Predicate=Readonly<{field:string;op:'eq';value:Scalar}|{field:string;op:'is-null'}>;
// Adapter MUST AND every predicate, bind values, use real IsNull(), and never silently skip a predicate.
export interface ScopedReadPort<S,R> {find(source:S,predicates:readonly Predicate[],limit:number):Promise<readonly R[]>}
export class TenantAwareRepository<S extends ManagedDataSource,R> {
  private readonly fields:ReadonlySet<string>;
  constructor(private readonly context:TenantContext,private readonly router:DataSourceRouter<S>,private readonly reader:ScopedReadPort<S,R>,private readonly scope:'GYM_SCOPED'|'BRANCH_SCOPED',private readonly softDelete:boolean,allowedFields:readonly string[]) {
    invariant(scope==='GYM_SCOPED'||scope==='BRANCH_SCOPED','DATABASE.QUERY.SCOPE_INVALID');
    this.fields=new Set(['id',...allowedFields]);
  }
  private predicates(filters:Readonly<Record<string,Scalar>>):readonly Predicate[] {
    const c=this.context.current();const result:Predicate[]=[{field:'libraryId',op:'eq',value:c.libraryId}];
    if(this.scope==='BRANCH_SCOPED'){invariant(uuid(c.branchId),'AUTH.TENANT.BRANCH_REQUIRED');result.push({field:'branchId',op:'eq',value:c.branchId});}
    if(this.softDelete)result.push({field:'deletedAt',op:'is-null'});
    invariant(filters&&Object.getPrototypeOf(filters)===Object.prototype,'DATABASE.QUERY.FILTER_INVALID');
    for(const [field,value] of Object.entries(filters)){
      invariant(!['libraryId','branchId','deletedAt','__proto__','constructor','prototype'].includes(field)&&this.fields.has(field)&&(/^[A-Za-z][A-Za-z0-9]*$/).test(field),'DATABASE.QUERY.FILTER_DENIED');
      invariant(typeof value==='string'||typeof value==='boolean'||(typeof value==='number'&&Number.isFinite(value)),'DATABASE.QUERY.FILTER_INVALID');
      result.push({field,op:'eq',value});
    }
    return Object.freeze(result.map(p=>Object.freeze(p)));
  }
  async find(filters:Readonly<Record<string,Scalar>>={},limit=20):Promise<readonly R[]> {
    invariant(Number.isSafeInteger(limit)&&limit>0&&limit<=100,'DATABASE.QUERY.LIMIT_INVALID');
    const p=this.predicates(filters);return this.router.withTenant(s=>this.reader.find(s,p,limit));
  }
  async findById(id:string):Promise<R|null>{invariant(uuid(id),'DATABASE.QUERY.ID_INVALID');return (await this.find({id},1))[0]??null;}
}
