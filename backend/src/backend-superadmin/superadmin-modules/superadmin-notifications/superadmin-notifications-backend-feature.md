# superadmin-notifications proposed domain map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- `notifications-delivery-logs/` — Logs tab and notification list/retry operations. Overview may consume existing read contract; no duplicate route ownership.
- `notifications-overview-dispatch/` — Overview/dispatch and target-account selector; list/retry owned by delivery logs, templates/usage separate. Wallet has no confirmed financial owner.
- `notifications-templates/` — Templates tab and independently named list/update adapter operations.
- `notifications-usage/` — Usage tab, independent analytics read adapter.

Bounded-context ownership and Rule 67 freeze remain pending; no arbitrary count lock.
