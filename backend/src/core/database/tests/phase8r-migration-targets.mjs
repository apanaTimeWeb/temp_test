// RESPONSIBILITY: Extract static PostgreSQL table targets for the WET audit.
// This is a deliberately bounded SQL text check, not a PostgreSQL parser or runtime proof.
export function migrationTargets(source) {
  const sql=source.replaceAll('\\"','"');
  const table='(?:"?([a-z_][a-z_0-9]*)"?\\s*\\.\\s*)?"?([a-z_][a-z_0-9]*)"?(?![a-z_0-9."])';
  const names=prefix=>[...sql.matchAll(new RegExp(prefix+table,'gi'))].map(m=>m[1]&&m[1]!=='public'?`${m[1]}.${m[2]}`:m[2]);
  return {
    creates:names('CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?'),
    alters:names('ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?'),
    refs:names('REFERENCES\\s+'),
    indexTargets:names('CREATE\\s+(?:UNIQUE\\s+)?INDEX\\s+(?:CONCURRENTLY\\s+)?(?:IF\\s+NOT\\s+EXISTS\\s+)?"?[a-z_0-9]+"?\\s+ON\\s+(?:ONLY\\s+)?'),
    drops:names('DROP\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?'),
  };
}
