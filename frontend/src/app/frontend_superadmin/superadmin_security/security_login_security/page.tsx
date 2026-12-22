// RESPONSIBILITY: Adapt the canonical route for security login security to its leaf-owned screen or redirect; it does not implement sibling workflows.
// FLOW: App Router -> superadmin_security/security_login_security/page.tsx -> canonical URL contract -> owning feature screen or redirect.
/** Canonical, directly refreshable route for the Login Security workflow. */
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import SuperadminSecurityLoginSecurityScreen from '@/app/frontend_superadmin/superadmin_security/security_login_security/components/SuperadminSecurityLoginSecurityScreen.tsx';

type SearchParams = Record<string, string | string[] | undefined>;
function firstValue(value: string | string[] | undefined): string | undefined { return Array.isArray(value) ? value[0] : value; }
/**
 * Resolves the canonical route for security login security and dispatches the selected view to its leaf-owned screen.
 * @param parameter Input required by the declared feature contract. Declared type: { searchParams?: Promise<SearchParams> | SearchParams; }.
 */
export default async function SuperadminSecurityLoginSecurityRoutePage({ searchParams }: { searchParams?: Promise<SearchParams> | SearchParams }) {
  const query = searchParams ? await searchParams : {};
  const id = firstValue(query.id);
  const tCopy = await getTranslations("SUPERADMIN_SECURITY");
  return <div className="min-w-0" data-feature-module="superadmin_security" data-feature-route="security_login_security">
    <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-text-secondary" role="status">{tCopy("COPY.MODULE_ROUTE_LOADING")}</div>}>
      <SuperadminSecurityLoginSecurityScreen id={id} />
    </Suspense>
  </div>;
}
