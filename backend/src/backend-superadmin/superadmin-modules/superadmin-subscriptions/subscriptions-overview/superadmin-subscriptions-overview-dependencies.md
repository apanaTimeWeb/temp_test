# superadmin-subscriptions-overview-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api.ts
  - Client functions: fetchSuperadminSubscriptionsOverview, createSuperadminSubscriptionOverview, updateSuperadminSubscriptionOverview
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.


## Approved Plans dependency support only (no new active business domain)
Subscription Overview owns the read-only hasAnyReference query against registered MASTER_DB superadmin_saas_subscriptions.plan_id. Pricing Catalog uses the injected contract while retaining its plan FOR UPDATE lock. Any reference, including historical, is considered evidence. This does not implement or authorize subscription mutation, renewal or proration. Future subscription writer must check active plan and capture its recurring amount/currency snapshot under coordinated locks. No cross-owner ORM, migration or business mutation added; no event consumer activated.
