// RESPONSIBILITY: Canonical PK naming for inherited base identity; never adds table prefixes.
import { createHash } from 'node:crypto';
import { DefaultNamingStrategy, type Table } from 'typeorm';

export class CanonicalConstraintNamingStrategy extends DefaultNamingStrategy {
  public override primaryKeyName(tableOrName: Table | string, _columnNames: string[]): string {
    const path = typeof tableOrName === 'string' ? tableOrName : tableOrName.name;
    const table = path.split('.').at(-1);
    if (!table || !/^[a-z][a-z0-9_]*$/.test(table)) throw new Error('DATABASE.TABLE.NAME_INVALID');
    const name = 'PK_' + table;
    return name.length <= 63 ? name : name.slice(0,54) + '_' + createHash('sha1').update(name).digest('hex').slice(0,8);
  }
}
