// RESPONSIBILITY: Common TENANT_DB gym scope; root branches have no redundant branch_id.
import { Column } from 'typeorm';
import { BaseMasterEntity } from './base-master.entity.js';
export abstract class BaseTenantEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  declare gymId: string;
}
