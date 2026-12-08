// RESPONSIBILITY: Common TENANT_DB gym scope; root branches have no redundant branch_id.
import { Column } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';
/**
 * Common TENANT_DB gym scope; root branches have no redundant branch_id.
 */
export abstract class BaseTenantEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' ,comment:"Persisted gym id value for records."})
  declare gymId: string;
}
