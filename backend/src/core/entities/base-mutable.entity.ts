// RESPONSIBILITY: Common mutable timestamps for durable records which are not soft-deletable.
import { UpdateDateColumn } from 'typeorm';
import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * Common mutable timestamps for durable records which are not soft-deletable.
 */
export abstract class BaseMutableEntity extends ImmutableBaseEntity {
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  declare updatedAt: Date;
}
