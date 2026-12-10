// RESPONSIBILITY: Common TENANT_DB gym scope; root branches have no redundant branch_id.
import { Column } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';
/**
 * Common TENANT_DB gym scope; root branches have no redundant branch_id.
 */
export abstract class BaseTenantEntity extends BaseMasterEntity {
  @Column({ name: 'library_id', type: 'uuid' ,comment:"Persisted library id value for records."})
  declare libraryId: string;
}
