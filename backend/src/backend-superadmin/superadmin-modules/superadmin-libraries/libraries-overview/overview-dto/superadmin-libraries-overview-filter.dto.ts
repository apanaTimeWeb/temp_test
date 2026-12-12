// RESPONSIBILITY: Request/response contract for libraries-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: LibraryDirectoryQueryService -> superadmin-libraries-overview-filter.dto.ts

// Parse directory pagination before passing it to the authorized library runtime.

import { InternalServerErrorException } from '@nestjs/common';

import { parseNumberedPage } from '@/core/utils/pagination.utils.js';

export function parseLibraryDirectoryQuery(query: unknown): Readonly<{ page: number; limit: number; search?: string }> {
  if (!query || typeof query !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(query))) {
    const pagination = parseNumberedPage(query);
    if (pagination.page > 10_000) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
    return pagination;
  }
  const rawObj = query as Record<string, unknown>;
  const searchRaw = typeof rawObj.search === 'string' ? rawObj.search : '';
  if (searchRaw.length > 30 || /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(searchRaw)) {
    throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  }
  const paginationInput = {
    ...(rawObj.page !== undefined ? { page: rawObj.page } : {}),
    ...(rawObj.limit !== undefined ? { limit: rawObj.limit } : {}),
  };
  const pagination = parseNumberedPage(paginationInput);
  if (pagination.page > 10_000) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  const trimmed = searchRaw.trim();
  return trimmed ? { ...pagination, search: trimmed } : pagination;
}

/** Parse the filter labels emitted by the library screen. Owner search requires a separate grant. */
export function parseLibraryPlanDirectoryQuery(input: unknown) {
  if (!input || typeof input !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) {
    throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  }
  const values = new Map<string, string>();
  for (const key of Reflect.ownKeys(input)) {
    const field = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== 'string' || !['page','limit','search','plan','status'].includes(key) || typeof field?.value !== 'string') {
      throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
    }
    values.set(key, field.value);
  }
  const page = parseLibraryDirectoryQuery(Object.fromEntries([...values].filter(([k]) => k === 'page' || k === 'limit')));
  const search = values.get('search') ?? '';
  const tiers = new Map([['starter','STARTER'],['pro','PROFESSIONAL'],['enterprise','ENTERPRISE']]);
  const statuses = new Map([['active','ACTIVE'],['maintenance','MAINTENANCE']]);
  function label(key: string, allowed: Map<string,string>): string | null {
    const raw = (values.get(key) ?? 'all').toLowerCase();
    if (raw === 'all') return null;
    const value = allowed.get(raw);
    if (!value) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
    return value;
  }
  if (search.length > 30 || /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(search)) throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  return { ...page, filter: { search: search.trim(), planTier: label('plan',tiers), status: label('status',statuses), includeOwner: Boolean(search.trim()) } };
}
