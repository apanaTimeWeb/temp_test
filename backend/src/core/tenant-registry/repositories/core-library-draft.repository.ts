// RESPONSIBILITY: Shared library owner; only DRAFT metadata, never tenant provisioning or activation.
import { randomBytes, randomUUID } from 'node:crypto';
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';

export interface LibraryTx {
  readonly queryRunner?: { readonly isTransactionActive: boolean } | null;
  query(sql: string, params?: unknown[]): Promise<unknown>;
}
export interface LibraryDraft {
  readonly code: string;
  readonly name: string;
  readonly city: string;
}
export interface LibraryReceipt {
  readonly id: string;
  readonly revision: number;
}
export interface LibraryCreateReceipt extends LibraryReceipt {
  readonly code: string;
}

export function snapshotLibraryDraft(value: unknown): Readonly<LibraryDraft> {
  invariant(
    value && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value)) && Reflect.ownKeys(value).length === 3,
    'LIBRARY.DRAFT.INVALID',
  );
  const get = (k: string): unknown => {
    const d = Object.getOwnPropertyDescriptor(value, k);
    invariant(d && 'value' in d, 'LIBRARY.DRAFT.INVALID');
    return d.value;
  };
  const code = get('code'), name = get('name'), city = get('city');
  invariant(
    typeof code === 'string' &&
      /^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code) &&
      typeof name === 'string' &&
      name.trim() === name &&
      name.length >= 1 &&
      name.length <= 120 &&
      typeof city === 'string' &&
      city.trim() === city &&
      city.length >= 1 &&
      city.length <= 120 &&
      !/[\x00-\x1f\x7f]/.test(name + city),
    'LIBRARY.DRAFT.INVALID',
  );
  return Object.freeze({ code, name, city });
}

function buildCityPrefix(city: string): string {
  const letters = city.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  return letters.length >= 2 ? letters : 'GEN';
}

function active(tx: LibraryTx): void {
  invariant(tx.queryRunner?.isTransactionActive === true, 'LIBRARY.TRANSACTION.REQUIRED');
}

export async function generateUniqueLibraryCode(tx: LibraryTx, city: string): Promise<string> {
  active(tx);
  const prefix = `LIB-${buildCityPrefix(city)}`;
  await tx.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['lib_code_gen']);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `${prefix}-${randomBytes(2).toString('hex').toUpperCase()}`;
    const existing = await tx.query('SELECT 1 FROM public.libraries WHERE UPPER(btrim(code)) = $1 LIMIT 1', [candidate]);
    active(tx);
    if (!Array.isArray(existing) || existing.length === 0) return candidate;
  }
  throw new Error('LIBRARY.CODE.GENERATION_FAILED');
}

export class CoreLibraryDraftRepository {
  constructor(private readonly db: string) {
    invariant(databaseName(db), 'LIBRARY.DATABASE.INVALID');
  }
  private async verify(tx: LibraryTx): Promise<void> {
    active(tx);
    const r = await tx.query(
      "SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation",
    );
    active(tx);
    invariant(Array.isArray(r) && r.length === 1 && r[0]?.name === this.db && r[0]?.read_only === 'off' && r[0]?.isolation === 'read committed', 'LIBRARY.DATABASE.MISMATCH');
  }
  private receipt(tx: LibraryTx, r: unknown, id: string, revision: number): Readonly<LibraryReceipt> {
    active(tx);
    invariant(Array.isArray(r) && r.length === 1 && r[0]?.id === id && r[0]?.revision === revision, 'LIBRARY.DRAFT.CONFLICT');
    return Object.freeze({ id, revision });
  }
  async create(tx: LibraryTx, input: unknown): Promise<Readonly<LibraryReceipt>> {
    const d = snapshotLibraryDraft(input), id = randomUUID();
    await this.verify(tx);
    const r = await tx.query(
      "INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1::uuid,$2,$3,$4,'DRAFT',0) RETURNING id::text AS id,revision",
      [id, d.code, d.name, d.city],
    );
    return this.receipt(tx, r, id, 0);
  }
  /** Creates a DRAFT library row, auto-generating a collision-safe unique code when omitted or blank. */
  async createWithResolvedCode(
    tx: LibraryTx,
    input: { readonly code?: string; readonly name: string; readonly city: string },
  ): Promise<Readonly<LibraryCreateReceipt>> {
    const rawCode = typeof input.code === 'string' && input.code.trim().length > 0 ? input.code.trim().toUpperCase() : undefined;
    await this.verify(tx);
    const resolvedCode = rawCode ?? (await generateUniqueLibraryCode(tx, input.city));
    const draft = snapshotLibraryDraft({ code: resolvedCode, name: input.name, city: input.city });
    const id = randomUUID();
    const r = await tx.query(
      "INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1::uuid,$2,$3,$4,'DRAFT',0) RETURNING id::text AS id,revision",
      [id, draft.code, draft.name, draft.city],
    );
    const base = this.receipt(tx, r, id, 0);
    return Object.freeze({ ...base, code: draft.code });
  }
  async replace(tx: LibraryTx, id: string, revision: number, input: unknown): Promise<Readonly<LibraryReceipt>> {
    invariant(uuid(id) && id === id.toLowerCase() && Number.isInteger(revision) && revision >= 0 && revision < 2147483647, 'LIBRARY.DRAFT.INVALID');
    const d = snapshotLibraryDraft(input);
    await this.verify(tx);
    // Code is immutable; no rename of tenant identity. Lock parent before checking dependent registry state.
    const rows = await tx.query("SELECT id::text AS id,code,revision FROM public.libraries WHERE id=$1::uuid AND status='DRAFT' AND deleted_at IS NULL FOR UPDATE", [id]);
    active(tx);
    invariant(Array.isArray(rows) && rows.length === 1 && rows[0]?.id === id && rows[0]?.revision === revision && rows[0]?.code === d.code, 'LIBRARY.DRAFT.CONFLICT');
    const refs = await tx.query('SELECT EXISTS(SELECT 1 FROM public.tenant_database_registries WHERE library_id=$1::uuid) AS provisioned', [id]);
    active(tx);
    invariant(Array.isArray(refs) && refs.length === 1 && refs[0]?.provisioned === false, 'LIBRARY.DRAFT.PROVISIONING_EXISTS');
    const r = await tx.query(
      "WITH changed AS (UPDATE public.libraries SET name=$2,city=$3,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND revision=$4 AND status='DRAFT' AND deleted_at IS NULL RETURNING id::text AS id,revision) SELECT * FROM changed",
      [id, d.name, d.city, revision],
    );
    return this.receipt(tx, r, id, revision + 1);
  }
}
