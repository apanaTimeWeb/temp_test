// RESPONSIBILITY: Legacy compile-time aliases and smoke-test descriptors only.
// Canonical ORM classes live in core/entities; this file never defines competing runtime entity classes.
export type {ImmutableBaseEntity} from '@/core/entities/immutable-base.entity.js';
export type {BaseMasterEntity as BaseEntity} from '@/core/entities/base-master.entity.js';
// Compatibility descriptors retained for dependency-free foundation smoke checks; not ORM metadata.
export const immutableColumns = Object.freeze({
  id: Object.freeze({name:'id',type:'uuid',primary:true}),
  createdAt: Object.freeze({name:'created_at',type:'timestamptz',nullable:false})
});
export const softDeleteColumns = Object.freeze({
  ...immutableColumns,
  updatedAt: Object.freeze({name:'updated_at',type:'timestamptz',nullable:false}),
  deletedAt: Object.freeze({name:'deleted_at',type:'timestamptz',nullable:true})
});
