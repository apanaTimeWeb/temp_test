// RESPONSIBILITY: Rule 94 canonical response metadata; never invent counts from cursor results.
export interface PaginationMeta {readonly total:number;readonly page:number;readonly limit:number;readonly totalPages:number;readonly hasNextPage:boolean;readonly hasPrevPage:boolean}
export interface NumberedPage<T> {readonly items:readonly T[];readonly meta:PaginationMeta}
