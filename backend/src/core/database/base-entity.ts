// RESPONSIBILITY: Define common persistence field shapes; TypeORM metadata binding is deferred.
export abstract class ImmutableBaseEntity {
  declare id: string;
  declare createdAt: Date;
}
export abstract class BaseEntity extends ImmutableBaseEntity {
  declare updatedAt: Date;
  declare deletedAt: Date | null;
}
export const immutableColumns = Object.freeze({
  id: Object.freeze({name:'id',type:'uuid',primary:true}),
  createdAt: Object.freeze({name:'created_at',type:'timestamptz',nullable:false})
});
export const softDeleteColumns = Object.freeze({
  ...immutableColumns,
  updatedAt: Object.freeze({name:'updated_at',type:'timestamptz',nullable:false}),
  deletedAt: Object.freeze({name:'deleted_at',type:'timestamptz',nullable:true})
});
