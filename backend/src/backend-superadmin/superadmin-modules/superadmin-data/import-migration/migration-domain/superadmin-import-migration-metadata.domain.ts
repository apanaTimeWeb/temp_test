// RESPONSIBILITY: Framework-free domain rules/models for import-migration (metadata).
// FLOW: services/repositories -> superadmin-import-migration-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

/**
 * Validate import count metadata without reading files or granting import authority.
 * Duplicate counts may overlap other categories; no partition semantics are assumed.
 * No side effects. Host validation and tenant authorization remain mandatory.
 */
export function validateImportCounts(total:unknown,counts:readonly unknown[]):void {
  if(typeof total!=='number'||!Number.isInteger(total)||total<0||total>2147483647)throw new InternalServerErrorException('IMPORT_TOTAL_INVALID');
  for(const count of counts){
    if(typeof count!=='number'||!Number.isInteger(count)||count<0||count>total)throw new InternalServerErrorException('IMPORT_COUNT_INVALID');
  }
}
