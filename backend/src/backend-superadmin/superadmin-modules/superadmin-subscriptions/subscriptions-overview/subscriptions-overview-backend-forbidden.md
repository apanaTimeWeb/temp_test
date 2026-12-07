# subscriptions-overview-backend-forbidden.md

1. Cross-submodule direct ES imports from `subscriptions-active-subscribers` or sibling modules are forbidden (Rule 12 / Strict WET).
2. Modifying `frontend/**` files from backend workflows is forbidden.
3. Skipping `SuperadminSubscriptionsOverviewAuthorizationService` or `CorePlatformCommandPolicyService` checks on any query/command endpoint is forbidden.
4. Mutating subscription status without recording audit + outbox + revision increment is forbidden.
