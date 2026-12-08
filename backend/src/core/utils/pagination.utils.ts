// RESPONSIBILITY: Strict bounded page input and canonical pagination metadata.
import type {PaginationMeta} from '@/core/types/pagination.types.js';
export function parseNumberedPage(value:unknown):Readonly<{page:number;limit:number;offset:number}>{
 if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value))||Reflect.ownKeys(value).some(k=>k!=='page'&&k!=='limit'))throw Error('VALIDATION.DTO.FAILED');
 function read(k:string,fallback:number,max:number):number {const d=Object.getOwnPropertyDescriptor(value,k);if(!d)return fallback;if(!('value' in d))throw Error('VALIDATION.DTO.FAILED');const v=d.value;const n=typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)?Number(v):v;if(typeof n!=='number'||!Number.isSafeInteger(n)||n<1||n>max)throw Error('VALIDATION.DTO.FAILED');return n;}
 const page=read('page',1,100000),limit=read('limit',100,100);return Object.freeze({page,limit,offset:(page-1)*limit});
}
export function buildPaginationMeta(total:number,page:number,limit:number):PaginationMeta {
 if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('PAGINATION.META.INVALID');
 const totalPages=Math.ceil(total/limit);return Object.freeze({total,page,limit,totalPages,hasNextPage:page<totalPages,hasPrevPage:page>1});
}
