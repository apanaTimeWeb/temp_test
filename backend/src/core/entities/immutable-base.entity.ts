// RESPONSIBILITY: Common UUID identity and UTC creation metadata; never soft-delete immutable records.
import { CreateDateColumn, PrimaryColumn } from 'typeorm';

/**
 * Common UUID identity and UTC creation metadata; never soft-delete immutable records.
 */
export abstract class ImmutableBaseEntity {
  // Owner command service generates UUID using node:crypto.randomUUID().
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  declare id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  declare createdAt: Date;
}
