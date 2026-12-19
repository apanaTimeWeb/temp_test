// RESPONSIBILITY: Leaf-local fail-closed object envelope extractor for superadmin_navigation/navigation_shell.
// FLOW: superadmin_navigation_shell.api.ts -> extractShellObject -> Zod schema parsing

export function extractShellObject<T extends Record<string, unknown> = Record<string, unknown>>(
  res: unknown,
): T | null {
  if (!res || typeof res !== 'object' || Array.isArray(res)) return null;
  const obj = res as Record<string, unknown>;
  if ('success' in obj) {
    if (obj.success === false) return null;
    if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
      return obj.data as T;
    }
    return null;
  }
  return obj as T;
}
