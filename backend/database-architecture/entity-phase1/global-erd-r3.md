# Proposed ERD R3 — review overlay, not physical schema

Historical Phase 1 registry preserved. Logical IDs below map to explicit physical table names in entity-candidate-registry-r3.json. Same DB links only. Cross DB references separately indexed. Composite refinements in relationship-integrity-review.json.

## MASTER_DB

```mermaid
erDiagram
  USERS {
    uuid id PK

  }
  LIBRARIES {
    uuid id PK

  }
  TENANT_DATABASE_REGISTRIES {
    uuid id PK
    uuid library_id FK
  }
  TENANT_PROVISIONING_ATTEMPTS {
    uuid id PK
    uuid library_id FK
  }
  LIBRARY_PROFILES {
    uuid id PK
    uuid library_id FK
  }
  ONBOARDING_SETUPS {
    uuid id PK
    uuid library_id FK
  }
  ROLES {
    uuid id PK

  }
  PERMISSIONS {
    uuid id PK

  }
  PERMISSION_ROLE_ASSIGNMENTS {
    uuid id PK
    uuid role_id FK
    uuid permission_id FK
  }
  ROLE_USER_ASSIGNMENTS {
    uuid id PK
    uuid role_id FK
    uuid user_id FK
    uuid library_id FK
    uuid branch_ref_id
  }
  USER_SESSIONS {
    uuid id PK
    uuid user_id FK
  }
  USER_LOGIN_ATTEMPTS {
    uuid id PK
    uuid user_id FK
  }
  USER_MFA_ENROLLMENTS {
    uuid id PK
    uuid user_id FK
  }
  SAAS_PLANS {
    uuid id PK

  }
  SAAS_PROMOTIONS {
    uuid id PK

  }
  SAAS_SUBSCRIPTIONS {
    uuid id PK
    uuid library_id FK
    uuid plan_id FK
  }
  PLATFORM_INVOICES {
    uuid id PK
    uuid library_id FK
    uuid subscription_id FK
  }
  PLATFORM_INVOICE_ITEMS {
    uuid id PK
    uuid invoice_id FK
  }
  LEDGER_ACCOUNTS {
    uuid id PK
    uuid library_id FK
  }
  LEDGER_JOURNALS {
    uuid id PK
    uuid reversal_of_id FK
  }
  LEDGER_ENTRIES {
    uuid id PK
    uuid journal_id FK
    uuid account_id FK
  }
  PAYMENT_TRANSACTION_RECEIPTS {
    uuid id PK
    uuid invoice_id FK
    uuid journal_id FK
  }
  FEATURE_DEFINITIONS {
    uuid id PK

  }
  PLATFORM_FEATURE_DEFAULTS {
    uuid id PK
    uuid feature_id FK
  }
  TENANT_FEATURE_OVERRIDES {
    uuid id PK
    uuid library_id FK
    uuid branch_ref_id
    uuid feature_id FK
    uuid updated_by_id FK
  }
  QUOTA_REQUESTS {
    uuid id PK
    uuid library_id FK
    uuid submitted_by_id FK
    uuid reviewed_by_id FK
  }
  SECURITY_IP_RULES {
    uuid id PK
    uuid added_by_id FK
  }
  SECURITY_LOGIN_POLICIES {
    uuid id PK

  }
  SECURITY_PASSWORD_POLICIES {
    uuid id PK

  }
  SECURITY_MFA_POLICIES {
    uuid id PK

  }
  SECURITY_THREAT_RECORDS {
    uuid id PK

  }
  BACKUP_SCHEDULES {
    uuid id PK

  }
  BACKUP_EXECUTIONS {
    uuid id PK
    uuid schedule_id FK
    uuid library_id FK
    uuid requested_by_id FK
  }
  BACKUP_SNAPSHOTS {
    uuid id PK
    uuid execution_id FK
    uuid library_id FK
  }
  RESTORE_EXECUTIONS {
    uuid id PK
    uuid snapshot_id FK
    uuid target_library_id FK
    uuid operator_id FK
    uuid audit_log_id FK
  }
  RESTORE_DRILLS {
    uuid id PK
    uuid snapshot_id FK
    uuid operator_id FK
  }
  IMPORT_PREFLIGHTS {
    uuid id PK
    uuid library_id FK
  }
  IMPORT_BATCHES {
    uuid id PK
    uuid library_id FK
    uuid preflight_id FK
    uuid rollback_snapshot_id FK
    uuid operator_id FK
  }
  IMPORT_VALIDATION_ISSUES {
    uuid id PK
    uuid preflight_id FK
    uuid batch_id FK
  }
  EXPORT_JOBS {
    uuid id PK
    uuid library_id FK
    uuid branch_ref_id
    uuid requested_by_id FK
  }
  RETENTION_RULES {
    uuid id PK

  }
  ARCHIVE_RECORDS {
    uuid id PK
    uuid library_id FK
    uuid retention_rule_id FK
  }
  LEGAL_HOLDS {
    uuid id PK
    uuid archive_record_id FK
    uuid actor_id FK
  }
  INTEGRATION_PROVIDERS {
    uuid id PK

  }
  PLAN_PROVIDER_ENTITLEMENTS {
    uuid id PK
    uuid plan_id FK
    uuid provider_id FK
  }
  API_KEYS {
    uuid id PK
    uuid rotated_from_id FK
  }
  API_RATE_LIMIT_POLICIES {
    uuid id PK

  }
  WEBHOOK_ENDPOINTS {
    uuid id PK

  }
  WEBHOOK_DELIVERIES {
    uuid id PK
    uuid webhook_id FK
    uuid event_id FK
  }
  WEBHOOK_DELIVERY_ATTEMPTS {
    uuid id PK
    uuid delivery_id FK
  }
  INTEGRATION_DIAGNOSTIC_EVENTS {
    uuid id PK
    uuid provider_id FK
  }
  NOTICES {
    uuid id PK
    uuid posted_by_id FK
  }
  NOTICE_AUDIENCES {
    uuid id PK
    uuid notice_id FK
    uuid library_id FK
    uuid branch_ref_id
  }
  NOTIFICATIONS {
    uuid id PK
    uuid target_library_id FK
    uuid target_user_id FK
  }
  NOTIFICATION_TEMPLATES {
    uuid id PK
    uuid modified_by_id FK
  }
  NOTIFICATION_TEMPLATE_CHANNELS {
    uuid id PK
    uuid template_id FK
  }
  NOTIFICATION_DELIVERY_ATTEMPTS {
    uuid id PK
    uuid notification_id FK
  }
  SUPPORT_TICKETS {
    uuid id PK
    uuid library_id FK
    uuid assignee_id FK
    uuid contact_user_id FK
  }
  SUPPORT_TICKET_MESSAGES {
    uuid id PK
    uuid ticket_id FK
    uuid sender_id FK
  }
  SUPPORT_TICKET_ATTACHMENTS {
    uuid id PK
    uuid ticket_id FK
    uuid message_id FK
  }
  SUPPORT_TICKET_ESCALATIONS {
    uuid id PK
    uuid ticket_id FK
    uuid actor_id FK
  }
  AUDIT_LOGS {
    uuid id PK
    uuid actor_id FK
    uuid library_id FK
  }
  EVENTS_LOG {
    uuid id PK
    uuid library_id FK
  }
  OUTBOX_EVENTS {
    uuid id PK

  }
  PLATFORM_SETTINGS {
    uuid id PK

  }
  BRANDING_SETTINGS {
    uuid id PK

  }
  LIBRARY_CONFIGURATION_DEFAULTS {
    uuid id PK

  }
  IDEMPOTENCY_KEYS {
    uuid id PK
    uuid actor_id FK
  }
  CREDIT_NOTES {
    uuid id PK
    uuid invoice_id FK
    uuid reversal_journal_id FK
  }
  PROMOTION_REDEMPTIONS {
    uuid id PK
    uuid promotion_id FK
    uuid library_id FK
    uuid subscription_id FK
  }
  USER_INVITATIONS {
    uuid id PK
    uuid library_id FK
    uuid user_id FK
  }
  SUPPORT_ACCESS_GRANTS {
    uuid id PK
    uuid ticket_id FK
    uuid library_id FK
    uuid grantee_user_id FK
    uuid grantor_user_id FK
    uuid audit_log_id FK
  }
  NOTIFICATION_RECIPIENTS {
    uuid id PK
    uuid notification_id FK
    uuid library_id FK
    uuid recipient_user_id FK
  }
  PLAN_FEATURE_ENTITLEMENTS {
    uuid id PK
    uuid plan_id FK
    uuid feature_id FK
  }
  LIBRARIES ||--o| TENANT_DATABASE_REGISTRIES : library_id
  LIBRARIES ||--o{ TENANT_PROVISIONING_ATTEMPTS : library_id
  LIBRARIES ||--o| LIBRARY_PROFILES : library_id
  LIBRARIES o|--o{ ONBOARDING_SETUPS : library_id
  ROLES ||--o{ PERMISSION_ROLE_ASSIGNMENTS : role_id
  PERMISSIONS ||--o{ PERMISSION_ROLE_ASSIGNMENTS : permission_id
  ROLES ||--o{ ROLE_USER_ASSIGNMENTS : role_id
  USERS ||--o{ ROLE_USER_ASSIGNMENTS : user_id
  LIBRARIES o|--o{ ROLE_USER_ASSIGNMENTS : library_id
  USERS ||--o{ USER_SESSIONS : user_id
  USERS o|--o{ USER_LOGIN_ATTEMPTS : user_id
  USERS ||--o{ USER_MFA_ENROLLMENTS : user_id
  LIBRARIES ||--o{ SAAS_SUBSCRIPTIONS : library_id
  SAAS_PLANS ||--o{ SAAS_SUBSCRIPTIONS : plan_id
  LIBRARIES o|--o{ PLATFORM_INVOICES : library_id
  SAAS_SUBSCRIPTIONS o|--o{ PLATFORM_INVOICES : subscription_id
  PLATFORM_INVOICES ||--o{ PLATFORM_INVOICE_ITEMS : invoice_id
  LIBRARIES o|--o{ LEDGER_ACCOUNTS : library_id
  LEDGER_JOURNALS o|--o{ LEDGER_JOURNALS : reversal_of_id
  LEDGER_JOURNALS ||--o{ LEDGER_ENTRIES : journal_id
  LEDGER_ACCOUNTS ||--o{ LEDGER_ENTRIES : account_id
  PLATFORM_INVOICES o|--o{ PAYMENT_TRANSACTION_RECEIPTS : invoice_id
  LEDGER_JOURNALS o|--o{ PAYMENT_TRANSACTION_RECEIPTS : journal_id
  FEATURE_DEFINITIONS ||--o| PLATFORM_FEATURE_DEFAULTS : feature_id
  LIBRARIES ||--o{ TENANT_FEATURE_OVERRIDES : library_id
  FEATURE_DEFINITIONS ||--o{ TENANT_FEATURE_OVERRIDES : feature_id
  USERS o|--o{ TENANT_FEATURE_OVERRIDES : updated_by_id
  LIBRARIES ||--o{ QUOTA_REQUESTS : library_id
  USERS o|--o{ QUOTA_REQUESTS : submitted_by_id
  USERS o|--o{ QUOTA_REQUESTS : reviewed_by_id
  USERS o|--o{ SECURITY_IP_RULES : added_by_id
  BACKUP_SCHEDULES o|--o{ BACKUP_EXECUTIONS : schedule_id
  LIBRARIES o|--o{ BACKUP_EXECUTIONS : library_id
  USERS o|--o{ BACKUP_EXECUTIONS : requested_by_id
  BACKUP_EXECUTIONS o|--o{ BACKUP_SNAPSHOTS : execution_id
  LIBRARIES o|--o{ BACKUP_SNAPSHOTS : library_id
  BACKUP_SNAPSHOTS ||--o{ RESTORE_EXECUTIONS : snapshot_id
  LIBRARIES o|--o{ RESTORE_EXECUTIONS : target_library_id
  USERS o|--o{ RESTORE_EXECUTIONS : operator_id
  AUDIT_LOGS o|--o{ RESTORE_EXECUTIONS : audit_log_id
  BACKUP_SNAPSHOTS ||--o{ RESTORE_DRILLS : snapshot_id
  USERS o|--o{ RESTORE_DRILLS : operator_id
  LIBRARIES ||--o{ IMPORT_PREFLIGHTS : library_id
  LIBRARIES ||--o{ IMPORT_BATCHES : library_id
  IMPORT_PREFLIGHTS o|--o{ IMPORT_BATCHES : preflight_id
  BACKUP_SNAPSHOTS o|--o{ IMPORT_BATCHES : rollback_snapshot_id
  USERS o|--o{ IMPORT_BATCHES : operator_id
  IMPORT_PREFLIGHTS o|--o{ IMPORT_VALIDATION_ISSUES : preflight_id
  IMPORT_BATCHES o|--o{ IMPORT_VALIDATION_ISSUES : batch_id
  LIBRARIES ||--o{ EXPORT_JOBS : library_id
  USERS o|--o{ EXPORT_JOBS : requested_by_id
  LIBRARIES ||--o{ ARCHIVE_RECORDS : library_id
  RETENTION_RULES o|--o{ ARCHIVE_RECORDS : retention_rule_id
  ARCHIVE_RECORDS ||--o{ LEGAL_HOLDS : archive_record_id
  USERS o|--o{ LEGAL_HOLDS : actor_id
  SAAS_PLANS ||--o{ PLAN_PROVIDER_ENTITLEMENTS : plan_id
  INTEGRATION_PROVIDERS ||--o{ PLAN_PROVIDER_ENTITLEMENTS : provider_id
  API_KEYS o|--o{ API_KEYS : rotated_from_id
  WEBHOOK_ENDPOINTS ||--o{ WEBHOOK_DELIVERIES : webhook_id
  EVENTS_LOG o|--o{ WEBHOOK_DELIVERIES : event_id
  WEBHOOK_DELIVERIES ||--o{ WEBHOOK_DELIVERY_ATTEMPTS : delivery_id
  INTEGRATION_PROVIDERS o|--o{ INTEGRATION_DIAGNOSTIC_EVENTS : provider_id
  USERS o|--o{ NOTICES : posted_by_id
  NOTICES ||--o{ NOTICE_AUDIENCES : notice_id
  LIBRARIES o|--o{ NOTICE_AUDIENCES : library_id
  LIBRARIES o|--o{ NOTIFICATIONS : target_library_id
  USERS o|--o{ NOTIFICATIONS : target_user_id
  USERS o|--o{ NOTIFICATION_TEMPLATES : modified_by_id
  NOTIFICATION_TEMPLATES ||--o{ NOTIFICATION_TEMPLATE_CHANNELS : template_id
  NOTIFICATIONS ||--o{ NOTIFICATION_DELIVERY_ATTEMPTS : notification_id
  LIBRARIES o|--o{ SUPPORT_TICKETS : library_id
  USERS o|--o{ SUPPORT_TICKETS : assignee_id
  USERS o|--o{ SUPPORT_TICKETS : contact_user_id
  SUPPORT_TICKETS ||--o{ SUPPORT_TICKET_MESSAGES : ticket_id
  USERS o|--o{ SUPPORT_TICKET_MESSAGES : sender_id
  SUPPORT_TICKETS ||--o{ SUPPORT_TICKET_ATTACHMENTS : ticket_id
  SUPPORT_TICKET_MESSAGES o|--o{ SUPPORT_TICKET_ATTACHMENTS : message_id
  SUPPORT_TICKETS ||--o{ SUPPORT_TICKET_ESCALATIONS : ticket_id
  USERS o|--o{ SUPPORT_TICKET_ESCALATIONS : actor_id
  USERS o|--o{ AUDIT_LOGS : actor_id
  LIBRARIES o|--o{ AUDIT_LOGS : library_id
  LIBRARIES o|--o{ EVENTS_LOG : library_id
  USERS ||--o{ IDEMPOTENCY_KEYS : actor_id
  PLATFORM_INVOICES ||--o{ CREDIT_NOTES : invoice_id
  LEDGER_JOURNALS o|--o{ CREDIT_NOTES : reversal_journal_id
  SAAS_PROMOTIONS ||--o{ PROMOTION_REDEMPTIONS : promotion_id
  LIBRARIES ||--o{ PROMOTION_REDEMPTIONS : library_id
  SAAS_SUBSCRIPTIONS o|--o{ PROMOTION_REDEMPTIONS : subscription_id
  LIBRARIES ||--o{ USER_INVITATIONS : library_id
  USERS o|--o{ USER_INVITATIONS : user_id
  SUPPORT_TICKETS ||--o{ SUPPORT_ACCESS_GRANTS : ticket_id
  LIBRARIES ||--o{ SUPPORT_ACCESS_GRANTS : library_id
  USERS ||--o{ SUPPORT_ACCESS_GRANTS : grantee_user_id
  USERS ||--o{ SUPPORT_ACCESS_GRANTS : grantor_user_id
  AUDIT_LOGS o|--o{ SUPPORT_ACCESS_GRANTS : audit_log_id
  NOTIFICATIONS ||--o{ NOTIFICATION_RECIPIENTS : notification_id
  LIBRARIES o|--o{ NOTIFICATION_RECIPIENTS : library_id
  USERS o|--o{ NOTIFICATION_RECIPIENTS : recipient_user_id
  SAAS_PLANS ||--o{ PLAN_FEATURE_ENTITLEMENTS : plan_id
  FEATURE_DEFINITIONS ||--o{ PLAN_FEATURE_ENTITLEMENTS : feature_id
```

## TENANT_DB

```mermaid
erDiagram
  BRANCHES {
    uuid id PK
    uuid gym_id
  }
  BRANCH_MANAGER_ASSIGNMENTS {
    uuid id PK
    uuid gym_id
    uuid branch_id FK
    uuid user_id
  }
  BRANCHES ||--o{ BRANCH_MANAGER_ASSIGNMENTS : branch_id
```

## Logical cross-database references
| Child | Column | Parent | Guard |
| --- | --- | --- | --- |
| branches | gym_id | libraries | Indexed UUID; authorized application/event validation only, no physical FK |
| branch_manager_assignments | gym_id | libraries | Indexed UUID; authorized application/event validation only, no physical FK |
| branch_manager_assignments | user_id | users | Indexed UUID; authorized application/event validation only, no physical FK |
| role_user_assignments | branch_ref_id | branches | Indexed UUID; authorized application/event validation only, no physical FK |
| tenant_feature_overrides | branch_ref_id | branches | Indexed UUID; authorized application/event validation only, no physical FK |
| export_jobs | branch_ref_id | branches | Indexed UUID; authorized application/event validation only, no physical FK |
| notice_audiences | branch_ref_id | branches | Indexed UUID; authorized application/event validation only, no physical FK |

