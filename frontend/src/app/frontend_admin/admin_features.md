# Admin Role — Canonical Domain Inventory

The active Admin role exposes eleven primary business domains plus the role navigation container (`admin_navigation`). Each business domain is a redirect-only root with direct leaf routes; submodules are presented in domain-level secondary navigation.

## admin_dashboard

- `dashboard_overview` → `/admin/admin_dashboard/dashboard_overview`
- `dashboard_reports` → `/admin/admin_dashboard/dashboard_reports`

## admin_members

- `members_directory` → `/admin/admin_members/members_directory`
- `members_enquiries` → `/admin/admin_members/members_enquiries`
- `members_blacklist` → `/admin/admin_members/members_blacklist`
- `members_plans` → `/admin/admin_members/members_plans`
- `members_coupons` → `/admin/admin_members/members_coupons`

## admin_seats

- `seats_matrix` → `/admin/admin_seats/seats_matrix`
- `seats_management` → `/admin/admin_seats/seats_management`

## admin_shifts

- `shifts_management` → `/admin/admin_shifts/shifts_management`
- `shifts_gap` → `/admin/admin_shifts/shifts_gap`

## admin_lockers

- `lockers_matrix` → `/admin/admin_lockers/lockers_matrix`

## admin_finance

- `finance_payments` → `/admin/admin_finance/finance_payments`
- `finance_refunds` → `/admin/admin_finance/finance_refunds`
- `finance_referrals` → `/admin/admin_finance/finance_referrals`
- `finance_auto_suspend` → `/admin/admin_finance/finance_auto_suspend`
- `finance_security_deposits` → `/admin/admin_finance/finance_security_deposits`

## admin_accounting

- `accounts_daily_settlement` → `/admin/admin_accounting/accounts_daily_settlement`
- `accounts_expenses` → `/admin/admin_accounting/accounts_expenses`
- `accounts_financial_reports` → `/admin/admin_accounting/accounts_financial_reports`
- `accounts_seat_gap_report` → `/admin/admin_accounting/accounts_seat_gap_report`

## admin_assets

- `assets_register` → `/admin/admin_assets/assets_register`

## admin_communication

- `communication_notices` → `/admin/admin_communication/communication_notices`
- `communication_complaints` → `/admin/admin_communication/communication_complaints`
- `communication_notification_center` → `/admin/admin_communication/communication_notification_center`
- `communication_whatsapp_templates` → `/admin/admin_communication/communication_whatsapp_templates`
- `communication_whatsapp_logs` → `/admin/admin_communication/communication_whatsapp_logs`

## admin_staff

- `staff_directory` → `/admin/admin_staff/staff_directory`
- `staff_attendance` → `/admin/admin_staff/staff_attendance`
- `staff_payroll` → `/admin/admin_staff/staff_payroll`

## admin_settings

- `settings_branches` → `/admin/admin_settings/settings_branches`
- `settings_profile` → `/admin/admin_settings/settings_profile`
- `settings_security` → `/admin/admin_settings/settings_security`
- `settings_support` → `/admin/admin_settings/settings_support`

## admin_navigation

- `admin_navigation_sidebar` (role sidebar menu configuration and collapse controls)
- `navigation_shell` (role header, branch selector, notifications, profile menu, logout modal, QueryClient provider)
