# subscriptions-active-subscribers-backend-forbidden.md

1. Cross-submodule direct ES imports from `subscriptions-overview` or sibling modules are forbidden (Rule 12 / Strict WET).
2. Sending bulk WhatsApp messages without `superadmin.subscriptions.active_subscribers.whatsapp_dispatch` permission is forbidden.
3. Dispatching messages to subscribers lacking a verified `phone` number is forbidden.
