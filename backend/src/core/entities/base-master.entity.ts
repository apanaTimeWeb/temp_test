// RESPONSIBILITY: Common persistence metadata for soft-deletable MASTER_DB rows.
import { DeleteDateColumn } from 'typeorm';
import { BaseMutableEntity } from '@/core/entities/base-mutable.entity.js';

/**
 * Common persistence metadata for soft-deletable MASTER_DB rows.
 */
export abstract class BaseMasterEntity extends BaseMutableEntity {
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  declare deletedAt: Date | null;
}
