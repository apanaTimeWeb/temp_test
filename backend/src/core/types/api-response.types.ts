// RESPONSIBILITY: Rule 28 canonical response envelope (number is the HTTP wire status).
import type {PaginationMeta} from '@/core/types/pagination.types.js';
export type ApiResponse<T> = ApiSuccess<T>|ApiFailure;
export interface ApiSuccess<T>{readonly success:true;readonly message:string;readonly data:T;readonly meta?:PaginationMeta;readonly requestId:string;readonly statusCode?:number}
export interface ValidationErrorItem {readonly field:string;readonly message:string}
export interface ApiFailure{readonly success:false;readonly message:string;readonly data:null;readonly error:string;readonly errorCode:string;readonly statusCode:number;readonly requestId:string;readonly validationErrors?:readonly ValidationErrorItem[]}
