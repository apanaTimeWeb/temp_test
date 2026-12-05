// RESPONSIBILITY: Common tenant identity for TENANT_DB rows; never used for MASTER_DB.
import { Column } from 'typeorm';
import { BaseMasterEntity } from './base-master.entity.js';

export abstract class BaseTenantEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  declare gymId: string;

  @Column({ name: 'branch_id', type: 'uuid', nullable: true })
  declare branchId: string | null;
}
