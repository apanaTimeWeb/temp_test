// RESPONSIBILITY: Canonical master-owned organization metadata; never user identity or tenant activation.
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import type {LibraryTx,LibraryReceipt} from '@/core/tenant-registry/repositories/core-library-draft.repository.js';
const error='LIBRARY.ORGANIZATION.INVALID';
const names=['legalBusinessName','ownerName','contactEmail','contactPhone','address','state','postalCode','countryCode','timezone','taxRegistrationNumber','websiteUrl'] as const;
type Field=typeof names[number];
export interface OrganizationRead {readonly id:string;readonly revision:number;readonly organization:Readonly<Record<Field,string|null>>}
export type Organization=Readonly<Record<Exclude<Field,'timezone'>,string|null>&{timezone:string}>;
const lengths:Record<Field,number>={legalBusinessName:200,ownerName:120,contactEmail:254,contactPhone:32,address:500,state:120,postalCode:32,countryCode:2,timezone:100,taxRegistrationNumber:32,websiteUrl:2048};
const SINGLE_LINE_CONTROL_RE=/[\u0000-\u001f\u007f\uD800-\uDFFF]/u;
const ADDRESS_WRITE_CONTROL_RE=/[\u0000-\u0009\u000b-\u001f\u007f\uD800-\uDFFF]/u;
const ADDRESS_READ_CONTROL_RE=/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f\uD800-\uDFFF]/u;
export function snapshotOrganization(input:unknown):Organization{
 invariant(input!==null&&typeof input==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(input))&&Reflect.ownKeys(input).length===names.length,error);
 const result:Partial<Record<Field,string|null>>={};
 for(const k of names){const d=Object.getOwnPropertyDescriptor(input,k);invariant(d&&'value'in d,error);const raw=d.value;
  if(raw===null&&k!=='timezone'){result[k]=null;continue;}
  invariant(typeof raw==='string',error);
  const v=k==='address'?raw.replace(/\r\n?/g,'\n'):raw;
  const controlRe=k==='address'?ADDRESS_WRITE_CONTROL_RE:SINGLE_LINE_CONTROL_RE;
  invariant(v.length>0&&v.length<=lengths[k]&&v.trim()===v&&!controlRe.test(v),error);result[k]=v;
 }
 const r=result as Organization;
 invariant(/^(?:UTC|[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)+)$/.test(r.timezone),error);
 if(r.countryCode!==null)invariant(/^[A-Z]{2}$/.test(r.countryCode),error);
 if(r.contactEmail!==null)invariant(/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(r.contactEmail),error);
 if(r.contactPhone!==null)invariant(/^\+?[0-9][0-9 ()-]*$/.test(r.contactPhone)&&r.contactPhone.replace(/\D/g,'').length>=7&&r.contactPhone.replace(/\D/g,'').length<=15,error);
 if(r.websiteUrl!==null){let url:URL;try{url=new URL(r.websiteUrl);}catch{throw new Error(error);}invariant(url.protocol==='https:'&&!url.username&&!url.password&&!!url.hostname,error);}
 return Object.freeze(r);
}
function active(tx:LibraryTx):void{invariant(tx.queryRunner?.isTransactionActive===true,'LIBRARY.TRANSACTION.REQUIRED');}
function row(value:unknown):Record<string,unknown>{invariant(Array.isArray(value)&&value.length===1&&value[0]&&typeof value[0]==='object'&&!Array.isArray(value[0]),'LIBRARY.ORGANIZATION.EVIDENCE_INVALID');return value[0] as Record<string,unknown>;}
export class CoreLibraryOrganizationRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'LIBRARY.DATABASE.INVALID');}
 // Caller must enforce a distinct sensitive-read permission and audit the access before returning the result.
 async read(tx:LibraryTx,id:string):Promise<Readonly<OrganizationRead>|null>{
  invariant(uuid(id)&&id===id.toLowerCase(),error);active(tx);
  const db=row(await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation"));active(tx);
  invariant(db.name===this.db&&db.isolation==='repeatable read','LIBRARY.DATABASE.MISMATCH');
  const records=await tx.query('SELECT id::text AS id,revision,legal_business_name AS "legalBusinessName",owner_name AS "ownerName",contact_email AS "contactEmail",contact_phone AS "contactPhone",address,state,postal_code AS "postalCode",country_code AS "countryCode",timezone,tax_registration_number AS "taxRegistrationNumber",website_url AS "websiteUrl" FROM public.libraries WHERE id=$1::uuid AND current_database()=$2 AND deleted_at IS NULL',[id,this.db]);active(tx);
  invariant(Array.isArray(records)&&records.length<=1,'LIBRARY.ORGANIZATION.EVIDENCE_INVALID');if(records.length===0)return null;
  const record=row(records),revision=record.revision;
  invariant(record.id===id&&typeof revision==='number'&&Number.isInteger(revision)&&revision>=0&&revision<=2147483647,'LIBRARY.ORGANIZATION.EVIDENCE_INVALID');
  const output:Partial<Record<Field,string|null>>={};
  for(const k of names){const d=Object.getOwnPropertyDescriptor(record,k);invariant(d&&'value'in d,'LIBRARY.ORGANIZATION.EVIDENCE_INVALID');const v=d.value;
   const controlRe=k==='address'?ADDRESS_READ_CONTROL_RE:SINGLE_LINE_CONTROL_RE;
   invariant(v===null||typeof v==='string'&&v.length>0&&v.length<=lengths[k]&&!controlRe.test(v),'LIBRARY.ORGANIZATION.EVIDENCE_INVALID');output[k]=v;
  }
  return Object.freeze({id,revision,organization:Object.freeze(output as Record<Field,string|null>)});
 }
 async configure(tx:LibraryTx,id:string,expected:number,input:unknown):Promise<Readonly<LibraryReceipt>>{
  invariant(uuid(id)&&id===id.toLowerCase()&&Number.isInteger(expected)&&expected>=0&&expected<2147483647,error);
  const data=snapshotOrganization(input);active(tx);
  const db=row(await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation,current_setting('transaction_read_only',true) AS read_only"));active(tx);
  invariant(db.name===this.db&&db.isolation==='read committed'&&db.read_only==='off','LIBRARY.DATABASE.MISMATCH');
  const current=row(await tx.query("SELECT id::text AS id,revision FROM public.libraries WHERE id=$1::uuid AND status='DRAFT' AND deleted_at IS NULL AND current_database()=$2 FOR UPDATE",[id,this.db]));active(tx);
  invariant(current.id===id&&current.revision===expected,'LIBRARY.DRAFT.CONFLICT');
  // REQUESTED metadata alone has not begun provisioning. Lock the registry to serialize with its worker CAS.
  const refs=await tx.query('SELECT status,revision,schema_version,verified_at FROM public.tenant_database_registries WHERE library_id=$1::uuid AND current_database()=$2 FOR UPDATE',[id,this.db]);active(tx);
  invariant(Array.isArray(refs)&&refs.length<=1,'LIBRARY.DRAFT.PROVISIONING_EXISTS');
  if(refs.length===1){const r=row(refs);invariant(r.status==='REQUESTED'&&r.revision===0&&r.schema_version===null&&r.verified_at===null,'LIBRARY.DRAFT.PROVISIONING_EXISTS');}
  const tz=row(await tx.query('SELECT EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=$1) AS valid',[data.timezone]));active(tx);invariant(tz.valid===true,'LIBRARY.ORGANIZATION.TIMEZONE_INVALID');
  const saved=row(await tx.query("WITH changed AS (UPDATE public.libraries SET legal_business_name=$4,owner_name=$5,contact_email=$6,contact_phone=$7,address=$8,state=$9,postal_code=$10,country_code=$11,timezone=$12,tax_registration_number=$13,website_url=$14,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND revision=$2 AND current_database()=$3 AND status='DRAFT' AND deleted_at IS NULL RETURNING id::text AS id,revision) SELECT * FROM changed",[id,expected,this.db,...names.map(k=>data[k])]));active(tx);
  invariant(saved.id===id&&saved.revision===expected+1,'LIBRARY.DRAFT.CONFLICT');return Object.freeze({id,revision:expected+1});
 }
}
