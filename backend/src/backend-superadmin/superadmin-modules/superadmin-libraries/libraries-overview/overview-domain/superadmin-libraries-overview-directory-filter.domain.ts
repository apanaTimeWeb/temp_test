// RESPONSIBILITY: Validate internal library-directory filters without invoking accessors.
// FLOW: SuperadminLibrariesOverviewReadRepository | superadmin-libraries-overview-runtime.factory.ts -> superadmin-libraries-overview-directory-filter.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export const libraryStatuses=['DRAFT','ACTIVE','TRIAL','MAINTENANCE','SUSPENDED'] as const;
export type LibraryStatus=typeof libraryStatuses[number];
export interface LibraryDirectoryFilter {readonly search:string;readonly status:LibraryStatus|null}
export function normalizeLibraryDirectoryFilter(input:unknown):Readonly<LibraryDirectoryFilter>{
 const fail=()=>{throw new InternalServerErrorException('LIBRARY.READ.FILTER_INVALID');};
 if(input===null||typeof input!=='object'||Array.isArray(input)||![Object.prototype,null].includes(Object.getPrototypeOf(input)))return fail();
 if(Reflect.ownKeys(input).some(k=>k!=='search'&&k!=='status'))return fail();
 const field=(key:string,fallback:unknown):unknown=>{const d=Object.getOwnPropertyDescriptor(input,key);if(!d)return fallback;if(!('value' in d))return fail();return d.value;};
 const search=field('search',''),status=field('status',null);
 if(typeof search!=='string'||search.length>30||/[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(search))return fail();
 if(status!==null&&!libraryStatuses.some(x=>x===status))return fail();
 return Object.freeze({search:search.trim(),status:status as LibraryStatus|null});
}
