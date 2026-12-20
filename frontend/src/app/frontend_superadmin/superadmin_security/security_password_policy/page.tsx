// RESPONSIBILITY: Adapt the canonical route for security password policy to its leaf-owned screen or redirect; it does not implement sibling workflows.
// FLOW: App Router -> superadmin_security/security_password_policy/page.tsx -> canonical URL contract -> owning feature screen or redirect.
/** Canonical, directly refreshable route for the Password Policy workflow. */
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import SuperadminSecurityPasswordPolicyScreen from '@/app/frontend_superadmin/superadmin_security/security_password_policy/components/SuperadminSecurityPasswordPolicyScreen.tsx';

type SearchParams = Record<string, string | string[] | undefined>;
function firstValue(value: string | string[] | undefined): string | undefined { return Array.isArray(value) ? value[0] : value; }
/**
 * Resolves the canonical route for security password policy and dispatches the selected view to its leaf-owned screen.
 * @param parameter Input required by the declared feature contract. Declared type: { searchParams?: Promise<SearchParams> | SearchParams; }.
 */
export default async function SuperadminSecurityPasswordPolicyRoutePage({ searchParams }: { searchParams?: Promise<SearchParams> | SearchParams }) {
  const query = searchParams ? await searchParams : {};
  const id = firstValue(query.id);
  const tCopy = await getTranslations("SUPERADMIN_SECURITY");
  return <div className="min-w-0" data-feature-module="superadmin_security" data-feature-route="security_password_policy">
    <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-text-secondary" role="status">{tCopy("COPY.MODULE_ROUTE_LOADING")}</div>}>
      <SuperadminSecurityPasswordPolicyScreen id={id} />
    </Suspense>
  </div>;
}
