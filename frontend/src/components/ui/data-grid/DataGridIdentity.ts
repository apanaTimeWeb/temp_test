const fallbackRowIdentity = new WeakMap<object, number>();
let nextFallbackRowIdentity = 1;

export function getObjectFallbackIdentity(row: object): string {
  let identity = fallbackRowIdentity.get(row);
  if (!identity) {
    identity = nextFallbackRowIdentity++;
    fallbackRowIdentity.set(row, identity);
  }
  return `object:${identity}`;
}

export function getStableRowIdentity<TRow extends object>(row: TRow): string {
  const identityKeys = ['id', 'uuid', 'code', 'key'] as const;
  for (const key of identityKeys) {
    if (!(key in row)) continue;
    const value = row[key as keyof TRow];
    if (typeof value === 'number' && Number.isFinite(value)) return `${key}:${String(value)}`;
    if (typeof value === 'string' && value.trim()) return `${key}:${value.trim()}`;
  }
  return getObjectFallbackIdentity(row);
}
