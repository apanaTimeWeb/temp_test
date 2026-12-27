# Ek field kahan se dikhani hai? Database ownership audit

26 December 2026 · [Schema, types, keys aur constraints](PROJECT_DATABASE_REFERENCE.md) · Read-only local PostgreSQL checks + backend source review

**Deletion decision — 0 fields approved.** Kisi column ko is report ke basis par drop, merge, blank ya overwrite mat karo. Summary ke baad [AI implementation handoff](#ai-implementation-handoff) padho.

**Seedha jawab** — Login account ka current email aur username `users` se lo. Ek hi insaan library ka employee, member aur kisi ticket ka requester ho sakta hai. Uska login badalne se payroll contact, parent ka address ya purani receipt apne aap badalna galat ho sakta hai. Pehle screen ka sawal fix karo — “aaj ka account?”, “is library ka contact?” ya “us waqt kisko bheja tha?”

| Pehle kya dekhna hai | Local evidence | Faisla |
|---|---|---|
| Superadmin → Users Directory | 9 linked rows mein 3 temporary-password flags disagree. 2 aur directory rows ka user missing | Flag `users` se hi rakho. Current list already aisa karti hai. Directory-only creation supported hai. Dono records preserve karo |
| Admin → Profile vs Superadmin → Libraries | 2 linked profiles mein name, email, phone, timezone har field ka 1 mismatch | Shared fields ka writer align karo. Contact verify kiye bina overwrite risky hai |
| Admin → Staff / Members | 5 staff mein 1 unlinked, 5 members mein 5 unlinked | Inner join se log gayab honge. Account aur local contact separate dikhao |
| Manager → Membership | 11 active subscriptions mein sirf 3 scoped live members mile | Member summary ko subscription join se abhi replace mat karo |
| Superadmin → Billing / Subscriptions | 6 invoice records vs 0 typed invoices. 3 overview records ke ID links fail | Pehle identity mapping. Empty result ko zero business mat samjho |
| Admin ↔ Superadmin Support | 7 pairs mein 6 baar NULL vs empty list. Content differences 0 | Ek reply count difference ka business rule verify karo. Internal notes kabhi expose mat karo |

**Reading guide** — “Live” ka matlab `deleted_at IS NULL` jahan available hai, account status ACTIVE hona zaroori nahi. Counts ek local snapshot ke hain. Linked comparison mein null aur value ko alag gina (`IS DISTINCT FROM`). Har field ka count independently hai. Match se semantics prove nahi hote, mismatch se cause prove nahi hota. “Aaj” source behaviour hai, “target” recommendation hai. File mein koi personal value, credential ya migration nahi hai.

## AI implementation handoff

**Scope** — UI ka har existing field, label, edit control, validation, filter, export, print, badge aur action preserve karo. Kisi column ka source change karne ke liye UI field hide, disable, rename ya remove nahi karna. Existing API routes, request aliases, response keys, types, optional vs null, casing, pagination aur permissions same rahenge. Database lookup backend ki responsibility hai. Frontend ko doosre module ki API se data jodne ko mat kaho.

**Decision for the next AI** — Pehle neeche ke seven fields ka replacement verify karo. **Abhi physical deletion list khaali hai.** Sirf D1 ko pehla possible retirement candidate maano. D2 aur P1–P5 blocked hain. Inke liye future replacement tabhi valid hai jab neeche ka condition prove ho. Baaki har column default **KEEP** hai, including section 4 ke parallel models. Section 8 duplicate spelling ka index hai, deletion list nahi. Is report ko padhne se migration, data overwrite ya production change ki authorization nahi milti.

### Field by field decision

`d = public.superadmin_users_directory_records`, `u = public.users`, `p = public.admin_profile_settings`, `l = public.libraries`, `s = public.superadmin_saas_subscriptions`. IDs verified server context se lo. Neeche ke mappings existing read contract aur conditional future replacement ko alag rakhte hain.

| ID · storage under review | UI/API same rahega | Proposed source if old storage retired | Decision and business reason |
|---|---|---|---|
| D1 · `d.is_temporary_password` | `isTemporaryPassword` where returned | Linked account par `u.is_temporary_password`. Directory SQL alias `is_temporary_password` preserve | **Verify first.** Current account reads already use u. 3/9 linked mein d true aur u false. d se u ko overwrite karna purana forced-password-change wapas la sakta hai |
| D2 · `d.two_factor` | `twoFactor`, filter, summary, security detail | Verified account badge ke liye `user_mfa_enrollments` existence. Directory-only intent ka verified replacement nahi | **Hold.** 2 unlinked directory rows mein 1 par two_factor true. Enrollment join is information ko reconstruct nahi kar sakta |
| P1 · `p.library_name` | `libraryName`, edit form `fullName` | `l.name` only if same display identity | **Hold.** Personal-looking name form bhi libraryName bhejta hai. Legal name, owner aur account display name se replace mat karo |
| P2 · `p.contact_email` | `contactEmail`, input alias `email` | `l.contact_email` only if primary admin and business recipient are confirmed identical | **Hold.** Primary admin aur organisation contact separate ho sakte hain. `users.email` fallback forbidden |
| P3 · `p.contact_phone` | `contactPhone`, input alias `phone` | `l.contact_phone` under same verified purpose | **Hold.** Personal, billing, branch support aur library phone independent ho sakte hain. Formatting/clearing behaviour preserve |
| P4 · `p.business_timezone` | `businessTimezone` | `l.timezone` only if same operational timezone, valid IANA value and no override | **Hold.** Day boundaries, reporting aur reminder timing change ho sakti hai. Server timezone mat use karo |
| P5 · `p.saas_subscription_status` | Profile `saasSubscriptionStatus` and subscription `status` | Scoped `s.status` using selection below and existing response-specific formatting | **Hold.** Cached status is a real fallback. Missing subscription ke liye full replacement unverified |

### D1 and D2 — Superadmin Users Directory

[Routes](../../frontend/src/app/frontend_superadmin/superadmin_users/users_directory/config/superadmin_users_directory.url_config.ts#L19) · [Frontend fields](../../frontend/src/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes.ts#L7) · [List mapper](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.helpers.ts#L46) · [Security detail](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.ts#L45)

1. `/api/v1/superadmin/users/directory` mein live u root aur `d.id = u.id::text` live left join preserve karo. Unlinked directory records ko list mein inject mat karo. Security detail absent user par existing not-found behaviour preserve kare. Provisioning receipt, Security Overview aur target lookup ke different semantics hain.
2. **D1 read** — `COALESCE(u.is_temporary_password, false) AS is_temporary_password`. List mapper false par optional property omit karta hai. Security detail aur admin creation receipts ka apna boolean contract preserve karo. Provisioning receipt mein current request ka `hasTempPassword` use hota hai. Unlinked state mein unknown ko silently false se replace mat karo. Check all deployed and historical rows, not just live linked sample.
3. **D1 write** — Account creation, password reset, password change, session revocation, audit aur outbox preserve karo. [Directory insert/upsert](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.ts#L100), [Library Admin provisioning](../../backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.ts#L79), [password reset](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.ts#L110) d flag reference karte hain. Future retirement se pehle in statements ke column lists, positional parameters, updates and returned data saath check karo. `users.is_temporary_password` aur uske writers kabhi remove mat karo. Existing display already correct ho to query rewrite ki zaroorat nahi.
4. **D2 read** — One boolean per account via `EXISTS` where `user_id = u.id`, `deleted_at IS NULL` and uppercased status in ACTIVE, VERIFIED, ENROLLED. Raw one-to-many join se rows double ho sakti hain. [Summary](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-query.helpers.ts#L53) global hai, [filtered list](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-query.helpers.ts#L84) separate. [Column](../../frontend/src/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryColumns.tsx#L141), [export](../../frontend/src/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryExportUtils.ts#L34) aur [print](../../frontend/src/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryPrintUtils.ts#L24) preserve karo.
5. **D2 write** — [Form mapper](../../frontend/src/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryMappers.ts#L12) boolean submit karta hai. [Create](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.ts#L73) aur directory upsert tak trace karo. Enrollment verification, policy requirement aur submitted preference alag ho sakte hain. Manual checkbox se verified enrollment create mat karo. [MFA reset](../../backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.ts#L131) enrollment, users aur directory tino update karta hai. Unlinked true flag ka purpose, save/reload aur reset behaviour resolve hone tak d field retain karo.
6. **Stop** if any directory-only data would be lost, an old service still references the physical column, an audit or provisioning consumer needs the original value, or an existing action stops round-tripping. D1 ka outcome D2 ko automatically approve nahi karta.

### P1–P4 — Admin Profile and Superadmin Libraries

[Profile endpoints](../../frontend/src/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config.ts#L10) · [PATCH body](../../frontend/src/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.api.ts#L14) · [Profile mapper](../../backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.ts#L58) · [Field definitions](../../backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-setting.entity.ts#L22)

- **Current read** — `GET /api/v1/admin/settings/profile` pe saved p row first. Missing profile pe standalone [library fallback](../../backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-master-read.repository.ts#L40) sirf name, contact_email aur contact_phone select karta hai. Timezone aur currency service defaults hain. Future P4 ke liye existing fallback mein timezone available assume mat karo. Missing library, unavailable DB aur intentionally cleared value ko ek case mat banao.
- **Conditional lookup** — Authenticated library ke liye `p.library_id = l.id`, live records only. Same physical DB and permitted read ho to one library per saved profile. Split deployment mein authorised separate master read or existing projection use karo. Master fallback active transaction reject karta hai. Missing profile ka existing path preserve karo. Library mismatch, inaccessible row ya multiple owners pe switch rok do. Kisi aur library ka fallback nahi.
- **Missing data blocker** — Local five live libraries mein blank/NULL contact_email 3, contact_phone 3, timezone 2. Ye counts poori library population ke hain, sirf two profiles ke nahi. P1–P4 all NOT NULL on p. l par name required, baaki three nullable. Profile limits 160/255/32/64 characters respectively. Null, blank, invalid, truncated ya stale values ko silent defaults se valid mat banao. Owner-side validation aur future clears ki policy equivalent hone tak profile storage rakho.
- **Two forms, one PATCH** — [Edit form](../../frontend/src/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileEditForm.tsx#L52) fullName, email, phone aur bio translate karta hai. [Library form](../../frontend/src/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileLibraryForm.tsx#L51) current profile contacts dobara bhejta hai even if user edited only timezone. Isliye payload mein field present hona edit ka evidence nahi. Concurrent Superadmin change ke baad stale form save ke liye existing conflict handling verify karo. Agar safe stale-write detection existing contract mein possible nahi, switch block karo.
- **Writes** — [Upsert and RETURNING](../../backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.ts#L42) p fields require karte hain. Same save l ke four fields bhi likhta hai. [Superadmin edit](../../backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-settings.repository.ts#L38) separate path hai. Confirmed shared field ke liye authorised owner mutation aur response mapping first design karo. Agar existing rules mein allowed owner write path nahi milta, preserve current implementation and report blocker. Naya cross-module write/API mat banao. Required column ka insert pehle band karne se SQL fail ho sakta hai. Old schema compatibility prove karo.
- **Keep separate** — initials, logoUrl, bio, currencyCode, licenseKey, platformConfigDefaultId, subscription IDs, revision and updatedAt continue existing contract. Profile id ko library id se globally replace mat karo. PATCH response, subsequent GET, read-only panel, both edit forms, Superadmin list, invoice creation and notification recipients verify karo. Existing issued documents ko update mat karo.

### P5 — Account status and subscription summary

[Profile cache definition](../../backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-setting.entity.ts#L51) · [Backend selection](../../backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-subscription.repository.ts#L66) · [Response fallback](../../backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-subscription.repository.ts#L130) · [Profile badge](../../frontend/src/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileReadOnlyPanels.tsx#L94) · [Subscription panel](../../frontend/src/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileSubscriptionPanel.tsx#L73)

1. `GET /api/v1/admin/settings/profile/subscription` uses live s by verified `library_id`. Prefer group TRIAL, ACTIVE, PAST_DUE, GRACE_PERIOD, SUSPENDED equally over other statuses. Within group order `updated_at DESC, id DESC`, take one. Live plan via `s.plan_id → superadmin_saas_plans.id` left join. Missing plan must not hide subscription. Expiry evaluated separately. Do not invent ACTIVE-first, latest-expiry or profile-ID-only lookup.
2. **Correction to ID-only inference** — Local 2 profiles had no subscription IDs, yet this actual selection found 2/2. Both status strings matched ignoring case, 2/2 differed exactly. Across 5 live libraries, 1 had no live subscription and none had multiple. Multi-subscription scenario still needs fixtures. Preserve exact casing expected by each consumer, including future enum values. Case-insensitive comparison is diagnostic only.
3. Profile GET currently reads cached status or returns ACTIVE for missing profile. Subscription endpoint uses `s.status → p.saas_subscription_status → NONE`, with separate `hasSubscription` and `subscriptionExpired`. Frontend subscription panel prefers subscription status then profile status. Read-only badge reads profile directly. Keep both keys and fallback paths. Never use cached ACTIVE to grant access. DB error is not absence.
4. Future profile read can derive its existing key from selected s only after status formatting, no-subscription, missing-profile, plan missing, trial, grace, suspension, expiry, cancellation and renewal tie cases pass. Preserve p cache for unresolved cases. Route both reads through approved local logic, no frontend extra request. If fallback carries independent data, **keep P5 permanently**.

### Execution order and proof before any retirement

| Phase | Deliverable | Stop condition |
|---|---|---|
| 0 · Baseline | Read applicable project rules, confirm current master/tenant routing, schema, revisions and pending migrations. Capture authorised, redacted response fixtures for each affected screen and action | Unknown owner, scope or contract |
| 1 · Compare only | Run old vs proposed reads against same snapshot. Per field count exact, format-only, missing source, orphan, duplicate, intentional override and unexplained differences. Include historical rows separately | Any unresolved difference or lost row. Never repair by email, text label or newest timestamp alone |
| 2 · Verify writes | Trace create, update, reset, restore, scheduled jobs, imports, exports, background consumers, entity metadata, raw SQL, views, triggers, constraints and rolling versions. Test owner write then read from every affected surface | UI action becomes a no-op, missing required column, stale overwrite, visibility change or cross-submodule dependency |
| 3 · Compatible read change | Only where necessary, switch backend mapping per field behind a reversible release. Keep previous data and compatible writes while rollback depends on them. Compare response keys, values, nullability, errors, sorting, totals, permissions and latency | Unexpected regression. Restore original read path, reconcile intervening writes, keep storage |
| 4 · Separate decision | After new and rollback versions no longer require old storage, inventory every dependency again. Require explicit destructive scope, protected backup by original ID and tenant, tested restore including post-backup updates and owner migration review | No tested rollback, outstanding consumer, unrecoverable independent data or absent authorization means KEEP |

**Minimum test matrix** — In isolated fixtures run D1 create with/without temporary password, reset then change, session revocation, list and detail. D2 pending/verified/reset and directory-only records, filtered totals, print and CSV. P1–P4 both forms, stale saves, no profile, blank contacts, separate recipients, timezone day rollover. P5 both endpoints with/without subscription and duplicate ranking ties. For each include unauthorised actor, other library, soft-delete/restore, failed transaction and re-read after refresh. Do not mutate production to test.

**Next AI response format** — One row per ID with decision KEEP / BLOCKED / READ VERIFIED / READY FOR SEPARATE REVIEW, exact source and destination, UI/API evidence, all writer locations, fallback, comparison counts, tests actually run, rollback result and remaining blockers. Mark untested cases NOT_VERIFIED. READ VERIFIED alone never means delete. Re-adding an empty column does not restore data.

**Architecture** — No cross-submodule imports, exports, API calls or direct writes to another owner's tables. Existing audited paths describe current code, not permission to reproduce them. Keep same-module contracts, approved same-DB reads, tenant boundaries, audit, idempotency and outbox behaviour. If no safe replacement exists, leave that field intact and proceed with independent checks.

---

## Business review — kya preserve karna hai aur kyun

**Is review mein 0 fields delete ya merge karne ki recommendation hai.** Neeche “target” ka matlab ek particular screen ke liye proposed read source hai. Existing column, fallback, write, index ya validation ko hatane ki permission nahi hai. Rule 39A ek physical table ka owner define karta hai. Ek value ka alag audience, time period, scope ya unit ho sakta hai.

### 1. Login banne se pehle bhi directory record ka kaam hai

[Create request](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-admin-account-request.dto.ts#L15) mein password optional hai. [Library admin creation](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.ts#L79) pehle directory row banata hai. [Conditional step](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.ts#L102) mein temporary password hone par hi is path se `users` aur role assignment bante hain. Receipt phir bhi Active keh sakti hai. Local 2 unlinked entries par temporary flag false tha aur normalized case-insensitive email se bhi user match nahi mila. Ye observation unka origin prove nahi karti. Dono preserve karo. Auto-create, clean-up, email-based linking ya login grant mat karo.

- [Conflict check](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.ts#L65) directory username **aur** email dono check karta hai, deleted_at filter ke bina. Deleted row bhi reuse ko affect kar sakti hai.
- [Security Overview](../src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.ts#L122) directory se email, display_name, role, branch aur status leta hai. [Impersonation request](../src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.ts#L146) target bhi directory email se resolve karti hai. Sirf Users Directory screen ka join dekh kar ye fields hataane se workflows break ho sakte hain. Account eligibility aur permission separately validate karni hongi.
- [Provisioning](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.ts#L98) branch field mein library name bhi likhti hai. 11 live directory rows mein 6 ka label library name ke equal tha. Is text ko branch ID ya assignment ka evidence mat maano.
- [Staff create](../src/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-identity.repository.ts#L34) par same email/username se user banta hai. [Staff reset response](../src/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-identity.repository.ts#L155) staff row se details deta hai. Independently editable work email ka business rule establish nahi hua. Staff value ko guess karke rename ya overwrite mat karo.

### 2. Library contact badalne se kaun affect hoga?

Chaar differences **ek hi profile pair** mein the. Dono pairs mein dono logo URLs NULL the. Logo sync ka populated example nahi mila. [Admin save](../src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.ts#L83) name, email, phone aur timezone library mein bhi likhta hai, logo nahi. [Superadmin edit](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-settings.repository.ts#L38) independently library contact update kar sakta hai. [Notification recipient lookup](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.ts#L101) aur [invoice generation](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-auto-generate.repository.ts#L143) library contact use karte hain. Kisi ek side ka newest timestamp har field ka correct recipient prove nahi karta.

Example — Superadmin ne billing contact badla, Admin ne baad mein sirf bio edit kiya. Saved profile se old contact dobara library mein ja sakta hai. Ye code se identified risk hai, local difference ka confirmed reason nahi. Dono original values preserve karke business owner se public contact, billing aur notification destinations alag-alag validate karo. [Missing profile response](../src/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.ts#L137) mein default timezone, currency aur ACTIVE status mil sakte hain. In defaults ko verified account/subscription data mat maano.

### 3. Renewal mein do alag dues hona correct ho sakta hai

[Renewal calculation](../src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.ts#L59) aur [subscription insert](../src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.ts#L96) ka example, INR mein. Purana due ₹200, discounted plan ₹1,000, payment ₹850 aur usme fine ₹50. Fee ke liye ₹800 bache.

| Field | Is example mein result | Business use |
|---|---:|---|
| `admin_members.due_fee_minor` | ₹400 | Purana ₹200 + naya ₹1,000 − ₹800 |
| `manager_member_subscriptions.due_amount_minor` | ₹200 | Isi cycle ka ₹1,000 − ₹800 |
| `admin_members.total_paid_minor` | Purane total mein ₹850 add | Cumulative paid, is path mein fine included |
| `manager_member_subscriptions.paid_amount_minor` | ₹800 | Renewal mein fine nikaalne ke baad ka fee payment |

Ye amounts display rupees mein hain. DB mein minor units hain. Member due ko cycle due se replace karne par example mein ₹200 chhoot jayega. Ye specific renewal path ka calculation hai. CSV import, reversals, partial collections aur overpayment ko independently verify karna hoga.

**Empty fields bhi useful hain.** 8 live payments mein plan_name, shift_name aur period_start populated nahi the. Phir bhi [Admin payment writer](../src/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-write.repository.ts#L66) plan, shift aur period capture karta hai, [reader](../src/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-read.repository.ts#L81) unhe return karta hai aur [entity](../src/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-payment.entity.ts#L71) historical purpose document karti hai. Manager renewal ka [payment insert](../src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.ts#L108) alag column list use karta hai. Purani receipt par aaj ka plan historical fact bana kar mat dikhao. 6 platform invoice records mein sirf 2 ke email aur 2 ke phone populated the, sabhi 6 mein items non-null the. Missing contact se login email infer mat karo.

### 4. Support mein empty list aur missing reply alag hain

7 linked pairs mein 6 par Admin `[]` aur Superadmin SQL `NULL` tha. Sirf comparison ke liye NULL ko empty array maanne par **0 message differences** bache. DB mein koi normalization nahi ki gayi. Ek pair mein stored reply counts alag the. [Public sync](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-tenant-sync.helpers.ts#L55) [visibility filter](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-sync.helpers.ts#L66) lagata hai aur [counter](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-sync.helpers.ts#L93) sirf support_agent aur system roles ginta hai. Local 7/7 Admin counts is role count se match hue. [Admin reply writer](../src/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.ts#L175) doosri taraf increment bhi karta hai. Isliye append aur subsequent sync dono test karo. Internal notes ya poora Superadmin payload Admin UI mein copy mat karo.

### 5. Change se pehle kaunse business cases pass hone chahiye?

| Scenario | Expected result |
|---|---|
| Password ke saath aur bina admin provision, username reuse, suspended account | Directory listing, conflict checks aur actual sign-in eligibility independently correct hon |
| Same person multiple libraries, member without login, guardian contact | Sirf authorised library ka record dikhe. Parent aur work contact unchanged rahein |
| Branch override set, clear aur inherited value | Explicit override survive kare. Inheritance intended default pe laute |
| Plan rename, old receipt, prior due, fine, refund | Issued receipt unchanged rahe. Cycle aur cumulative totals separately reconcile hon |
| Public reply, internal note, do notification viewers | Private content hidden rahe. Ek user ka dismiss doosre ka unread na badle |
| Empty table, old deployment ya pending migration | Writer, reader, scheduled jobs, imports, exports, constraints aur restore path verify kiye bina storage retire na karo |

Ye verification scenarios hain. Is pass mein read-only SQL aggregates aur source checks hue, write operations ya end-to-end workflows execute nahi hue.

## 1. Superadmin → Users Directory aur login

`u = users`, `d = superadmin_users_directory_records`. Aaj list **u se shuru** hoti hai, live `d.id = u.id::text` left join hota hai. Reverse check mein 11 live d mein 9 live u mile. Baaki 2 ke liye deleted users include karke bhi ID match nahi mila. Ye do rows list mein independently nahi dikhti. Text IDs ko blindly UUID cast ya email se link mat karo.

| Screen field | Aaj ka path aur local result (9 linked) | Target / exception |
|---|---|---|
| Login email | `u.email`, `d.email` se 0 differences. Sign-in normalized email lookup karta hai | Account ke liye `u.email` only. Email ko permanent FK mat banao |
| Username | `u.username → d.username → email ka @ se pehle wala part`, stored pair 0 differences | `u.username`. Last fallback display label hai. Isse account create, login ya uniqueness decide mat karo |
| Name / phone | `u.display_name → d.display_name → u.username → u.email` aur `u.phone → d.phone`, dono 0 different | Account UI mein u. Clear kiya phone stale fallback se wapas na aaye. Pehle missing values aur intentional clears check karo |
| Temporary password | `u.is_temporary_password` vs `d.is_temporary_password` 3 different | Current query sahi source leti hai. Duplicate flag par filter, export ya security decision karne wale consumers check karo. Flag repair ke liye password reset ki zaroorat infer mat karo |
| Two factor | `d.two_factor` vs `u.mfa_enabled` 0 different. List `user_mfa_enrollments.user_id = u.id` ke ACTIVE / VERIFIED / ENROLLED existence se banti hai | Enrollment status se badge, effective policy alag. Sab 36 live accounts par existence aur user flag mein 0 differences. Pending, disabled, revocation aur multiple methods test karo |
| Status, lock | `u.status` aur `superadmin_security_account_locks.user_id = u.id::text`. `users.locked_at, lock_reason` bhi hain | Account disabled aur temporary lock alag dikhao. Lock reason, time aur expiry/unlock writer verify karo. Directory status se auth allow mat karo |
| Last login | Successful `user_login_attempts` ka latest `occurred_at`, fallback `d.last_login_at` | Successful sign-in ke liye event. Session activity aur staff last active ka time alag hai. Retention ke baad fallback hatane se last known time kho sakta hai |
| Role, library, branch | Latest unexpired `role_user_assignments.user_id → roles.id` via `role_id`, library via `library_id → libraries.id`. Branch label d.branch se, phir library name, phir Platform | Library name branch hone ka proof nahi. Assignment ka `branch_ref_id` verified same-library `branches.id` se resolve karo. Multiple scopes mein selected assignment ya list dikhao. Manager posting ke liye `branch_manager_assignments` ki time window dekho |

**Write risk** — Directory upsert aur security actions mirrors maintain karte hain. Profile password update users flag likhta hai. Ye potential divergence path hai, observed 3 rows ka cause establish nahi hua. Library admin provisioning username dono stores mein check karta hai. Mirror hataane se pehle reservations, unique constraints, restore, create, rename aur concurrent create test karo. Missing user ko manually resolve karo, purani directory row ko automatic login rights mat do.

Source — [public-auth-sign-in-read.repository.ts:34](../src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.ts#L34), [superadmin-users-directory-query.helpers.ts:8](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-query.helpers.ts#L8), [superadmin-users-directory-search.repository.ts:100](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.ts#L100), [superadmin-users-directory-security.repository.ts:85](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.ts#L85), [admin-settings-profile-write.repository.ts:100](../src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.ts#L100), [superadmin-libraries-overview-admin-account.repository.ts:27](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.ts#L27), [manager-settings-security-mfa.helper.ts:68](../src/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-mfa.helper.ts#L68).

### Har email ka matlab

| Field | Kiski value hai aur kya karna hai |
|---|---|
| `public_auth_registrations.email`, `user_invitations.recipient_email` | Signup candidate, invite ka intended destination. Existing user hona zaroori nahi. Acceptance ke baad account ko ID se refer karo |
| `user_login_attempts.attempted_email_masked`, `superadmin_security_threats_records.target_email` | Attempt / incident evidence. Unknown user bhi ho sakta hai. Current unmasked email se replace mat karo |
| `superadmin_security_login_policy_records.email`, `superadmin_security_mfa_policy_records.email` | Account/enrollment detail aur policy fields same table family mein hain. Live identity ke liye account_id ya enrollment_id ka mapping verify karke u join karo. Policy default ka email assume mat karo |
| `admin_staff.email`, `admin_members.email`, `admin_members.parent_email` | Staff record ka contact, member contact, guardian. Parent ko member ka login mat bhejo |
| `libraries.contact_email`, `admin_profile_settings.contact_email` | Organisation contact. Library admin login se alag. Section 2 mein shared-write evidence |
| `branches.email`, `admin_branch_settings.support_email` | Branch default aur support override. Library ya account address se blanket replace mat karo |
| `superadmin_settings_general_records.support_email`, `superadmin_settings_platform_settings.support_email` | Platform helpdesk. Settings record ka independent writer hai. Dono models preserve karo |
| `superadmin_subscriptions_overview_records.email` | Billing contact context. Library current contact tabhi use karo jab billing override absent aur mapping verified ho |
| `superadmin_billing_invoices.contact_email`, `superadmin_billing_invoices_records.email` | Issued document contact preserve karo. New draft ke liye approved billing contact |
| `superadmin_support_tickets_records.email` | Ticket contact. Reporter, library aur account alag ho sakte hain |
| `superadmin_billing_failure_policies.notify_email_on_failure` | Delivery switch hai, address nahi. `target_recipient` aur delivery `recipient` ko bhi historical destination samjho |

## 2. Admin, Manager aur library identity

### Staff aur members

- **Staff directory** aaj `admin_staff.name, username, email, phone` padhti hai. `master_user_id → users.id` par 4/5 linked, 1 NULL. Linked 4 mein name vs display_name, username, email, phone ke differences 0 each. Login username/email dikhane ke liye scoped staff se left join u, missing par “Account linked nahi hai”. Work email/phone local rakho jab tak product same contact guarantee na kare. Local uniqueness aur single-library manager name, phone, status sync ko preserve karo. Ek library mein staff inactive karne se doosri library ka login disable nahi hona chahiye.
- `admin_staff.staff_code` employee identifier hai. `role_label` job label ho sakta hai. `branch_manager_assignment_id → branch_manager_assignments.id` par staff ka user, library, branch aur starts_at/ends_at validate karo. Access ke liye roles, `permission_role_assignments`, `permissions` aur active scope. `superadmin_users_roles_records` ke label ko grant mat samjho. `last_active_at` compare karte waqt session activity aur last login alag rakho.
- **Member profile** ke 5/5 live `admin_members.master_user_id` NULL. `admin_members.name, email, phone, member_code, photo_storage_key` member source hi rakho. Account avatar aur member ID photo independently change ho sakte hain. `parent_phone` guardian ka hai. `enquiry_id → admin_enquiries.id` lead conversion link hai, old enquiry contact ko live member update se rewrite mat karo. `manager_admission_groups.coordinator_phone` group contact hai.

Source — [admin-staff-directory-read.repository.ts:18](../src/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-read.repository.ts#L18), [admin-staff-directory-write.repository.ts:88](../src/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-write.repository.ts#L88), [admin-staff-directory-identity.repository.ts:119](../src/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-identity.repository.ts#L119), [superadmin-users-directory-audit-outbox.helpers.ts:56](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-audit-outbox.helpers.ts#L56).

### Library profile vs branch

Superadmin library directory `libraries` padhti hai. Admin profile saved settings ko preference deta hai, missing profile par name/contact ka library fallback aur baaki kuch fields mein defaults. Join `admin_profile_settings.library_id = libraries.id` par 2/2 live pairs. Profile save ke transaction mein library bhi update hoti hai. Partial save mein old settings se untouched values bharne par stale overwrite ka risk hai.

| Admin settings | Superadmin source | Different / 2 | Target |
|---|---|---:|---|
| library_name | libraries.name | 1 | Shared public name. `legal_business_name` aur `owner_name` separate |
| contact_email | libraries.contact_email | 1 | Organisation email candidate. Dono values owner se verify karo |
| contact_phone | libraries.contact_phone | 1 | Organisation phone candidate. Country code/format compare karo |
| business_timezone | libraries.timezone | 1 | Operational timezone shared ho to library se lo. Reporting override ho to explicit rakho. Date cutoffs test karo |
| logo_url | libraries.logo_url | 0 | Branding override vs same logo intent confirm karo. Equal values se sync prove nahi hota |

Sirf confirmed shared values ke liye future option — library owner ka approved read. Current differences resolve hone tak dono values preserve karo. `initials, bio, currency_code, license_key, platform_config_default_id` ko name/contact ke saath merge mat karo. `saas_subscription_id, saas_plan_id, saas_subscription_status` compare with `superadmin_saas_subscriptions.id, plan_id, status` plus library and effective period. Multiple renewals mein arbitrary latest row mat lo.

**Branch** — `admin_branch_settings` ko `branches` par `(library_id, branch_id) → (library_id, id)` se map karo. Existing preference `address_override → address`, `support_phone → phone`, `support_email → email`, `timing_label → working_hours`, `total_capacity → capacity`, local status then branch active state. Ek live pair mein non-null capacity override different tha. Non-null timing, phone, email differences 0. Override ko preserve karo. Seat inventory count physical capacity ya allowed occupancy ka automatic replacement nahi hai.

Source — [admin-settings-profile.service.ts:131](../src/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.ts#L131), [admin-settings-profile-write.repository.ts:83](../src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.ts#L83), [superadmin-libraries-overview-enriched-directory.repository.ts:51](../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-enriched-directory.repository.ts#L51), [admin-settings-branches-read.repository.ts:33](../src/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-read.repository.ts#L33).

**Do extra checks** — 2/2 profiles mein status populated tha lekin subscription aur plan IDs dono NULL. Subscription summary library_id se lookup karti hai. P5 mein actual matched result dekho. Cached status ko verified subscription ka proof mat maano. Directory ke 9 linked accounts par latest unexpired assignment check mein 1 assignment missing, 0 populated branch references, 1 directory vs assignment library difference (NULL inclusive). UI helper role ko directory, phir Admin aur status ko unrecognized case mein Active dikha sakta hai. Missing scope ke liye explicit unassigned label safer hai. Role fallback se permissions nahi milni chahiye.

## 3. Members, operations aur paisa

Is section mein same library aur branch dono match karna jahan applicable ho. Library-wide catalog ke liye branch applicability bhi check karo. History par current-row filters blindly lagane se deleted member ka payment gayab ho sakta hai.

### Admission se renewal

`manager-members-new-admission-sql.constants.ts` mein member insert, locker occupy aur subscription insert teen alag statements hain. Ye actual repeated-write path hai. `manager_member_subscriptions.member_id → admin_members.id` par 11 live ACTIVE subscriptions mein 7 member IDs absent, 1 deleted aur 3 live scoped matches. Matched 3 mein plan, shift, end vs expiry date, paid vs total paid aur due amounts ke pairwise differences 0. **Sirf in 3 ko dekh kar lifetime aur period totals equal assume mat karo.**

| Kya dikhana hai | Kahan se | Kya alag rakhna hai |
|---|---|---|
| Member ki current plan / shift | `admin_members.plan_id → admin_membership_plans.id`, `shift_id → admin_shifts.id` | Subscription detail `manager_member_subscriptions.plan_id, shift_id, start_date, end_date`. Renewal se pehle overlapping periods, gaps aur valid status check. `join_date` first admission ho sakti hai |
| Price, outstanding | Plan list `price_minor, shift_rates_minor`. Contract `base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor` | `admin_members.total_paid_minor, due_fee_minor, fee_status` summaries reconcile with posted payments, waivers, credits, refunds, allocation and currency. Payment ko sirf member ID se har subscription mein count mat karo |
| Seat, locker | Current `admin_members.seat_id → admin_seats.id`, `locker_id → admin_lockers.id`. Reverse `admin_lockers.allotted_member_id → admin_members.id` | Local live links dono locker directions mein 0. One active allotment per applicable time/scope enforce karne se pehle conflicts check. `manager_seat_allocation_history` mein occupied_from/till, shift, custom_slots preserve. Seat maintenance status aur occupancy alag |
| Enquiry conversion | `admin_enquiries.converted_member_id ↔ admin_members.enquiry_id` respective IDs se reverse check | One-to-one verify karo, same phone se siblings merge mat karo. `admin_enquiry_follow_ups.by_staff_name` historical actor |
| Group | `admin_members.admission_group_id → manager_admission_groups.id` | `member_count` actual active roster ya agreed headcount confirm. Group discount, plan, total fee aur coordinator per-member values nahi |
| Attendance | `manager_member_attendances` se member/date/shift entries | `admin_members.consecutive_absent_days` summary. Excused leave, closed days aur timezone account karo. `admin_auto_suspend_rules` threshold independent. `manager_member_id_cards.expiry_date` card validity hai |
| Former member / complaint | `manager_alumni_records.member_id`, `admin_complaints.member_id`, `admin_blacklist_entries.member_id` | Exit deposit/status, previous_seat, student_name, student_phone/phone incident evidence ho sakte hain. Anonymous complaint ko joined identity se expose mat karo |

Source — [manager-members-new-admission-sql.constants.ts:21](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.ts#L21), [manager-members-new-admission-sql.constants.ts:44](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.ts#L44), [manager-members-new-admission-sql.constants.ts:57](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.ts#L57).

### Money aur derived fields

| Surface | Same-looking fields aur safe decision |
|---|---|
| Payment receipt | `admin_payments.plan_name, shift_name, period_start, period_end` payment-time labels rakho. Live catalog rename se issued receipt mat badlo. `admin_member_waivers.receipt_number` aur refund receipt ko automatic payment FK mat maano |
| Deposit / refund | `admin_refunds.security_deposit_id → admin_security_deposits.id`, `payment_id → admin_payments.id`. Deposit amount vs deposit_held_minor, deduction_amount_minor dono jagah, refunded_date vs processed_date reconcile by member, currency, approved state and partial refunds. Same deduction do baar subtract mat karo. Deposit seat_code historical ho sakta hai |
| Fines | `manager_fines.payment_id` vs `admin_payments.late_fee_minor`, `admin_lockers.lost_key_fine_minor`. Assessed, waived aur collected alag events. Pending schema ko live na maano. Same amount ko join key mat banao |
| Expenses | 4/4 live `admin_expenses.category_id` NULL aur `category_name` present. Current category `admin_expense_categories.id` se tabhi dikhana jab scoped mapping mile. Historic label preserve. `manager_asset_maintenance_logs.expense_id → admin_expenses.id`. Vendor aur cost quoted vs actual ho sakte hain, double expense mat jodo |
| Daily cash | `admin_daily_settlements.manager_id, manager_name, shift_name` mein identifier type verify karo. Opening, collected by mode, paid expenses, expected closing aur actual handover alag. Closed report ko current staff name ya edited amounts se silently rewrite mat karo |
| Referral | `admin_members.referred_by_member_id → admin_members.id` se current names. `admin_referrals.referrer_member_id, referred_member_names` ka free text identity key nahi. `bonus_earned_minor, redeemed_minor, balance_minor` reconcile with `admin_referral_payout_vouchers.referral_id`. Local referrals 0. `referral_points` money nahi |
| Coupons / promotions | `admin_coupons.used_count` vs eligible `admin_payments.coupon_id` redemptions, void/refund policy check. `superadmin_saas_promotions` and `superadmin_plans_promotion_redemptions` SaaS sales ke liye hain |
| Trust | `manager_member_trust_scores.total_promises, fulfilled_count, times_changed, badge` vs `manager_payment_promises` per-promise status/change count. Score period aur formula chahiye |
| Staff | `admin_staff_attendance, admin_staff_leave_requests, admin_staff_roster_slots` actual, approved leave aur planned work. `admin_staff_payrolls.staff_id → admin_staff.id`, payroll_month ke gross/net, deductions aur attendance_stats freeze. Current base salary se purana payout regenerate mat karo |
| Ledger | `ledger_entries` mein library/branch source postings. `superadmin_accounting_ledger_entries.journal_id → superadmin_accounting_ledger_journals.id` aur account_id → `superadmin_accounting_ledger_accounts.id`. Same direction, amount_minor_units aur currency se dedupe nahi. Source identity, balancing, reversal aur posting context chahiye |

## 4. Superadmin parallel models

Neeche **sirf is section ke tables mein** prefix `superadmin_` short kiya hai, except jahan full name explicitly diya hai. “Typed” se matlab structured model hai. Kisi table ka naam `_records` par khatam hone se uska data disposable nahi hota.

### Subscription, invoices aur support

1. **Subscription list** — `saas_subscriptions.library_id → public.libraries.id`, `plan_id → saas_plans.id`. Current library/plan names yahin se. Contract dates, price, discount aur cycle subscription se. `subscriptions_overview_records` ki 3 live rows ke id, library_id aur plan_id ka respective typed IDs se text comparison mein 0 matches each, deleted targets include karke bhi. Typed side 4 subscriptions aur 7 plans total. Name matching se merge unsafe. display_status, display_cycle, mrr, branches_count display calculations hain jinki rule parity verify karo. `subscriptions_overview_history` transitions preserve karo.
2. **Invoice list** — `billing_invoices_records` search/upsert path hai. Draft writer `billing_invoices` + `billing_invoice_items.invoice_id` use karta hai. Local totals 6 vs 0 invoice headers. Record `items` vs lines, `amount, subtotal, discount, cgst, sgst, igst` vs corresponding `*_minor`, `status` vs `payment_status` match karne se pehle units, tax rounding, currency, library, invoice number, issue date, lifecycle aur stable ID verify karo. Record `paid_amount, balance_due` ko `billing_payment_receipts` aur `billing_credit_note_records` / `billing_credit_notes` se reconcile karo. Receipt, credit, retry, settlement aur journal ek event nahi. Tenant/legal name, GST, address, contact aur plan at issue preserve karo.
3. **Tickets** — `public.admin_support_tickets.superadmin_ticket_id::text → support_tickets_records.id` plus library ID text equality. 7/7 live Admin tickets linked, subject differences 0, status OPEN vs Open 7, JSONB ke 6 raw differences sirf NULL vs empty list the. Missing reply ka evidence nahi mila. Admin save aur reply path records bhi likhta hai. Superadmin search records padhti hai. `support_tickets` typed rows 0. Target ek stable public message ID per ticket, audience filter before count/read. `support_ticket_messages.is_internal_note` aur records internal_notes private. `support_ticket_attachments`, `support_ticket_escalations`, replies_count, attachments_list, has_attachment aur resolution fields ko visibility-aware reconcile karo. `public.support_access_grants` ka actual expiry/access check karo, time_limited_access label se authorize mat karo.

Source — [superadmin-subscriptions-overview-search.sql.ts:15](../src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.sql.ts#L15), [superadmin-subscriptions-overview-read.repository.ts:10](../src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-read.repository.ts#L10), [superadmin-billing-invoices-write.repository.ts:27](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-write.repository.ts#L27), [superadmin-billing-invoices-tx.helpers.ts:196](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-tx.helpers.ts#L196), [admin-settings-support-write.repository.ts:175](../src/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.ts#L175), [superadmin-support-tickets-search.repository.ts:51](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.repository.ts#L51).

### Configuration, access aur integrations

Ye **review candidates** hain. Neeche field mapping migration se pehle verify karni hai. Appendix mein SQL examples se current path kholo. Khaali SQL cell se unused table infer nahi kar sakte.

| Model A ↔ Model B | Same fact ka candidate aur important difference |
|---|---|
| `users_roles_records` ↔ `public.roles` + permission assignments | name, description, scope, role_category, system and expiry flags. role_key mapping verify. permissions JSON aur user_count display projections ho sakte hain |
| `features_overview_records` ↔ `public.feature_definitions` + `platform_feature_defaults` | module_key ↔ feature_key, name, category, min_plan_tier ↔ minimum_plan_tier, api_endpoints ↔ endpoint_patterns. Tier flags default hain. `plan_feature_entitlements` plan + feature specific. Portal, hierarchy, core flag preserve |
| `features_tenant_overrides_records` ↔ `tenant_feature_overrides` | tenant_id/library_id, module_id/feature_id, branch_name/branch_ref_id resolve. Names display candidates. Expiry, reason, portal and branch scope preserve. Plan entitlement aur override ko ek boolean mein mat milao |
| `settings_general_records` ↔ `settings_platform_settings` | settings_key ↔ scope_key verify. platform_name, support_email/phone, logo, favicon, currency, timezone, language. branch_defaults JSON vs capacity/opening/closing etc. maintenance, data_retention, subscription_grace, api_config nested values individually compare |
| `settings_branding_records` ↔ `settings_branding_settings` | library_name vs display_name, tagline, colors. Platform brand, default library template aur actual library independent ho sakte hain |
| `settings_library_config_records` ↔ `settings_library_configuration_defaults` | app_name, colors, enable flags, payment methods, library_timezone. grace_period vs grace_period_days, penalty_per_day vs penalty_minor_per_day units. upi_id vs upi_identifier_ref raw/reference. `public.admin_library_pricing_rules.config` aur branch rules explicit overrides ho sakte hain |
| `security_login_policy_records` ↔ `security_login_policies` | policy_key vs scope_key, max_failed, lock_duration and session_timeout vs minutes, force_logout. Failed count, account details, captcha, quarantine aur recovery state separate |
| `security_mfa_policy_records` ↔ `security_mfa_policies` | enabled, step_up_auth aur enforcement scopes check. grace_logins ≠ grace_period_days, allowed_methods ≠ selected method. Enrollment data ko policy mat samjho |
| `security_password_policy_records` ↔ `security_password_policies` | upper/symbol/length/expiry vs require_upper/require_symbol/min_length/expiry_days. History, lowercase, algorithm preserve. `public.admin_security_policies` library scope verify |
| `security_ip_firewall_records` ↔ `security_ip_rules` | cidr vs ip_range, action vs rule_type, reason. Effective precedence aur normalized range verify |
| `security_threats_records` ↔ `security_threat_records` | incident ID, severity, detected_at, source_ip, status, target_user vs target_user_id. Mitigation evidence preserve. `public.admin_security_fraud_alerts` ko IP se merge nahi |
| `security_active_sessions_records` ↔ `public.user_sessions` | Live validity actual session se. session_id mapping, revocation, expiry verify. User label, IP, role at sign-in historical ho sakte hain. `security_account_elevations` temporary grant hai |
| `security_audit_logs_records` ↔ `public.audit_logs` | actor, resource, operation aur time similar. Event identity and audience verify. `public.events_log` aur `public.outbox_events` domain history and delivery ke independent records |
| `api_access_keys_records` ↔ `api_access_api_keys` | label/name, scopes/role_scope, key_prefix, status, last_used_at, rate_limit_rpm, ip_allowlist. Rotation, revoke and expiry preserve. Prefix identity nahi. Secret material report ya display mein nahi |
| `api_rate_limits_records` ↔ `api_rate_limits_api_rate_limit_policies` | plan_code vs scope_key, requests_per_minute, burst_limit, daily_quota, allowlist. Per-key override alag |
| `integrations_providers_records` ↔ `integrations_integration_providers` | provider_key + environment verify, enabled/is_enabled, name/category. credentials_masked display hai, credential_ref reference hai |
| `integration_entitlements_records` ↔ `integration_entitlements_plan_provider_entitlements` | plan_code + provider_key vs plan_id + provider_id. Verify code dictionary, environment and allowed. Plan name identity nahi |
| `integrations_logs_records` ↔ `public.integration_diagnostic_events` | request_id, direction, provider, method, occurred_at, latency_ms, status_code. Endpoint payload aur sanitized route template ka different exposure |
| `webhooks_endpoints_records` ↔ `webhooks_webhook_endpoints` | url, events/event_names, enabled/is_active, last_delivered_at. Library scope, secret_masked vs secret_ref. Same URL multiple registrations possible |
| `webhook_deliveries_records` ↔ `webhook_deliveries_webhook_deliveries` + `webhook_deliveries_webhook_delivery_attempts` | endpoint_id/webhook_id, event_type/event_name, attempt_count, status_code, last_attempt_at. Individual attempts preserve. target_url send-time copy |
| `data_archival_policies_records` ↔ `retention_rules` + `archive_records` + `legal_holds` | Policy days, rule_id, entity_type, tier, schedule vs actual record_id, archive and hold actions. Summary legal_hold_count se purge decision mat lo |
| `backup_operations_records` ↔ `restore_operations_records` | snapshot_id reference. Frequency and retention policy, snapshot checksum, restore verification aur target_library_id alag facts hain |

## 5. Notices, caches aur boundaries

- **Notification centre** — `admin_notifications.is_read` legacy fallback aur `admin_notification_reads.is_read` viewer state hain. `(library_id, notification_id, user_id)` par viewer first, phir fallback, dismissed_at exclude. Dashboard valid actor par yehi logic, missing actor par legacy. Local linked read pairs 0. Do users ka test karo jahan ek read/dismiss kare aur doosra unread rahe. Global true ko har user ka read backfill mat karo.
- `superadmin_communication_notices_records.id → admin_notices.superadmin_notice_id` aur **usi platform notice ka id → `admin_notifications.source_notice_id`**. Live non-null sources mein 6/6 Admin notices aur 6/6 bell rows platform se linked, title/message differences 0. Bell ID reference ka Admin notice ID se 0 match. [Bell sync writer](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-bell-sync.helper.ts#L98) library/branch delivery copies banata hai. Title, message, priority aur roles published copy ho sakte hain. `admin_notice_reads` notice acknowledgement hai. `superadmin_navigation_shell_alert_reads` actor-specific alert state hai. `superadmin_notifications_templates_records` editable template, `superadmin_notifications_dispatch_records` sending job, `superadmin_notifications_delivery_logs_records` destination outcome. `admin_whatsapp_templates` aur `admin_whatsapp_logs` mein same principle. Purana sent text live template se mat banao.
- `admin_locker_policies.lost_key_fee_minor` default aur `admin_lockers.lost_key_fine_minor` actual charge. `admin_member_renewal_reminders` delivery aur `admin_members.expiry_date` membership. `admin_member_metadata_options` available options aur saved category/department selected values. `superadmin_libraries_onboarding_setups` draft, `libraries` live organisation. Wallet credits/spend vs plan allowances separate.
- `idempotency_keys`, `manager_idempotency_keys`, OTP attempts, export artifacts, import batches/errors, tenant provisioning attempts, registry, system health overview aur navigation preferences ko same key, status, count ya timestamp par collapse mat karo. Retry scope, actor, event, expiry aur lifecycle independent hain. Same table name across databases bhi same row guarantee nahi karta.
- `id, library_id, branch_id, created_at, updated_at, deleted_at, revision` common hona expected hai. `currency` ko transaction par rakho. `status`, `name`, `role` aur `amount_minor` ka meaning row ke subject se aata hai. JSON, payloads, attachments, text labels aur nested config mein aur copies possible hain. Unki exact key inventory column names se nahi milti.

Source — [admin-communication-notification-center-read.repository.ts:54](../src/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center-read.repository.ts#L54), [admin-dashboard-overview-read.repository.ts:54](../src/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-read.repository.ts#L54), [superadmin-security-active-sessions-read.repository.ts:140](../src/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-read.repository.ts#L140).

### Extra ownership checks

- `admin_assets.vendor_name, vendor_contact` purchase vendor hain. `amc_vendor_name, amc_vendor_contact` maintenance contract ke liye hain. `manager_asset_maintenance_logs.asset_id` se specific repair link karo. Purchase cost, current book value aur service bill separate.
- `password_reset_otps.user_id` account link hai. OTP expiry aur retries session lifetime se alag. `tenant_database_registries.provisioning_attempt_id` ko `tenant_provisioning_attempts.attempt_id` aur library se verify karo. Registry current route hai, attempts stage history.
- `superadmin_import_migration_errors.batch_id` se `superadmin_import_migration_batches.id` lookup karo. Ek row ke multiple field errors possible hain. Error count ko failed_records mat banao. `superadmin_export_management_jobs` artifact checksum ko backup checksum se merge mat karo.
- `superadmin_messaging_tenant_wallets.wa_credits, sms_credits` actual wallet aur SaaS plan limits alag. `superadmin_navigation_shell_alerts` content, `superadmin_navigation_shell_preferences` actor preference aur `superadmin_system_health_overview_records` health snapshot hain.
- Local live enquiries with converted_member_id aur live refunds with security_deposit_id dono 0. In reverse joins ke liye populated test fixtures chahiye.
- Local feature overview aur tenant override records 4 each, lekin feature_definitions aur typed tenant overrides empty. General settings, library config, branding aur login/MFA/password policy records 1 each, corresponding structured tables empty. In cases mein direct switch se settings disappear ho sakti hain.

## 6. Safe implementation order

1. **Read-only reconciliation** — Pehle directory-only entries, profile differences, member links aur ticket public messages ke exceptions ID-wise restricted review mein resolve karo. Missing, soft-deleted, cross-library, duplicate, expired aur valid rows separate rakho. Never match by email/phone alone.
2. **Current account UI** — Authorised local repository mein existing same-DB read use karo. Directory list ke saath filters, exports aur detail same source check karo. Staff aur login contact ki semantics confirm karke hi response contract change karo. Actor ko permission na ho to account fields expose mat karo.
3. **Shared profile** — Shared fields ke liye ek owner aur explicit override ke liye clear/null behaviour document karo. Partial update, concurrent change, rename, timezone aur branch override test karo. Historical snapshots immutable rakho.
4. **Complex models** — Billing totals, renewals, support public/private, notification audiences aur effective permissions ke old/new results compare karo. Duplicate join se pagination, counts ya totals change nahi hone chahiye. Missing rows ko empty list se mask mat karo.
5. **Schema cleanup last** — Har table ka ek write owner. Cross-submodule API, import/export ya doosre owner ki table par direct write introduce mat karo. Approved same-DB reads scope ke andar. Separate databases ke liye existing authorised projection/event boundary. Dependency inventory, scoped backfill, constraints, parity tests aur rollback ke bina drop nahi. **Is report se koi column drop approved nahi hai.**

### Coverage aur limitations

Reference ke 158 master tables, 2,276 columns. Local master mein 255 applied migrations, reference mein [6 pending](PROJECT_DATABASE_REFERENCE.md#pending-master-migrations). `manager_fine_payments`, `manager_fines.paid_minor` aur `manager_member_subscriptions.revision` ko present assume mat karo. [Source-only entities](PROJECT_DATABASE_REFERENCE.md#source-entities-absent-from-the-physical-inventories) ke 7 declarations physical inventory ke bahar hain. [Tenant inventory](PROJECT_DATABASE_REFERENCE.md#tenant-table-directory) mein `branches`, `branch_manager_assignments` aur `migrations` ke 37 columns isolated migration replay se hain. Registry 0, live tenant parity unverified.

Field-purpose analysis aur key reader/writer review manually kiya. Neeche mechanical index se schema coverage cross-check ki. Ye production data audit, har ORM/dynamic SQL path ka execution, har frontend screen ka runtime test ya har JSON value ka comparison nahi hai. Local empty samples proof nahi hain. Report ke counts future data changes ke saath badlenge.

## 7. Master table lookup

**All rows** local count hai, soft-deleted bhi included. Isliye staff ki 13 total rows aur 5 live rows dono sahi hain. Zero rows ka matlab unused nahi hai. Number agle index mein table ko identify karta hai. Table link se full column definition kholo. Read/write links backend/src mein literal public SQL ke sample locations hain. Tests, migrations, ORM calls, generated statements aur multiline forms miss ho sakte hain. Dash ka matlab sample link nahi mila. SQL reference ownership ya runtime execution ka proof nahi.

| No. | Table | Columns | All rows | Read | Write |
|---:|---|---:|---:|---|---|
| 1 | [admin_assets](PROJECT_DATABASE_REFERENCE.md#master-admin-assets) | 27 | 2 | [JOIN](../src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L126) | [INSERT](../src/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register.repository.ts#L55) |
| 2 | [admin_auto_suspend_rules](PROJECT_DATABASE_REFERENCE.md#master-admin-auto-suspend-rules) | 12 | 2 | [FROM](../src/core/scheduler/core-member-auto-suspend-sweep.helper.ts#L11) | [INSERT](../src/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend-write.repository.ts#L31) |
| 3 | [admin_blacklist_entries](PROJECT_DATABASE_REFERENCE.md#master-admin-blacklist-entries) | 30 | 5 | [FROM](../src/core/scheduler/core-blacklist-expiry-sweep.helper.ts#L35) | [UPDATE](../src/core/scheduler/core-blacklist-expiry-sweep.helper.ts#L11) |
| 4 | [admin_branch_settings](PROJECT_DATABASE_REFERENCE.md#master-admin-branch-settings) | 22 | 1 | [FROM](../src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.ts#L86) | [INSERT](../src/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-repositories/manager-settings-branch-info.repository.ts#L142) |
| 5 | [admin_complaints](PROJECT_DATABASE_REFERENCE.md#master-admin-complaints) | 21 | 2 | [FROM](../src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L95) | [INSERT](../src/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints.repository.ts#L101) |
| 6 | [admin_coupons](PROJECT_DATABASE_REFERENCE.md#master-admin-coupons) | 15 | 4 | [FROM](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-base.repository.ts#L71) | [UPDATE](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission.repository.ts#L90) |
| 7 | [admin_daily_settlements](PROJECT_DATABASE_REFERENCE.md#master-admin-daily-settlements) | 28 | 0 | [FROM](../src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-counts.repository.ts#L151) | [UPDATE](../src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement.repository.ts#L81) |
| 8 | [admin_enquiries](PROJECT_DATABASE_REFERENCE.md#master-admin-enquiries) | 17 | 9 | [FROM](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-enquiry.helper.ts#L31) | [UPDATE](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.ts#L89) |
| 9 | [admin_enquiry_follow_ups](PROJECT_DATABASE_REFERENCE.md#master-admin-enquiry-follow-ups) | 11 | 0 | [FROM](../src/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-base.repository.ts#L134) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries.repository.ts#L72) |
| 10 | [admin_expense_categories](PROJECT_DATABASE_REFERENCE.md#master-admin-expense-categories) | 11 | 0 | [FROM](../src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.ts#L118) | [INSERT](../src/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-category-write.helper.ts#L25) |
| 11 | [admin_expenses](PROJECT_DATABASE_REFERENCE.md#master-admin-expenses) | 25 | 8 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-dataset.helper.ts#L24) | [INSERT](../src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.ts#L121) |
| 12 | [admin_library_pricing_rules](PROJECT_DATABASE_REFERENCE.md#master-admin-library-pricing-rules) | 7 | 0 | [FROM](../src/core/utils/locker-pricing.utils.ts#L73) | [INSERT](../src/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans-write.repository.ts#L112) |
| 13 | [admin_locker_policies](PROJECT_DATABASE_REFERENCE.md#master-admin-locker-policies) | 12 | 1 | [FROM](../src/core/utils/locker-pricing.utils.ts#L41) | [UPDATE](../src/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-policy.repository.ts#L66) |
| 14 | [admin_lockers](PROJECT_DATABASE_REFERENCE.md#master-admin-lockers) | 18 | 3 | [FROM](../src/core/feature-governance/core-quota-policy.service.ts#L57) | [UPDATE](../src/core/scheduler/core-member-auto-suspend-sweep.helper.ts#L84) |
| 15 | [admin_member_metadata_options](PROJECT_DATABASE_REFERENCE.md#master-admin-member-metadata-options) | 6 | 0 | [FROM](../src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.ts#L63) | [INSERT](../src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.ts#L85) |
| 16 | [admin_member_renewal_reminders](PROJECT_DATABASE_REFERENCE.md#master-admin-member-renewal-reminders) | 7 | 0 | [FROM](../src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.ts#L108) | [INSERT](../src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.ts#L133) |
| 17 | [admin_member_waivers](PROJECT_DATABASE_REFERENCE.md#master-admin-member-waivers) | 13 | 1 | [FROM](../src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-ledger.repository.ts#L59) | [INSERT](../src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-ledger.repository.ts#L136) |
| 18 | [admin_members](PROJECT_DATABASE_REFERENCE.md#master-admin-members) | 41 | 6 | [FROM](../src/core/feature-governance/core-quota-policy.service.ts#L54) | [UPDATE](../src/core/scheduler/core-blacklist-expiry-sweep.helper.ts#L30) |
| 19 | [admin_membership_plans](PROJECT_DATABASE_REFERENCE.md#master-admin-membership-plans) | 16 | 5 | [JOIN](../src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-read.repository.ts#L131) | [INSERT](../src/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans-write.repository.ts#L36) |
| 20 | [admin_notice_reads](PROJECT_DATABASE_REFERENCE.md#master-admin-notice-reads) | 5 | 0 | [FROM](../src/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices-read.repository.ts#L14) | [INSERT](../src/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices-write.repository.ts#L92) |
| 21 | [admin_notices](PROJECT_DATABASE_REFERENCE.md#master-admin-notices) | 22 | 31 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-sync.helper.ts#L99) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-sync.helper.ts#L34) |
| 22 | [admin_notification_reads](PROJECT_DATABASE_REFERENCE.md#master-admin-notification-reads) | 9 | 0 | [JOIN](../src/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.ts#L104) | [INSERT](../src/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.ts#L153) |
| 23 | [admin_notifications](PROJECT_DATABASE_REFERENCE.md#master-admin-notifications) | 16 | 22 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-bell-sync.helper.ts#L75) | [INSERT](../src/core/event-infrastructure/services/core-admin-domain-notification-projector.service.ts#L33) |
| 24 | [admin_payments](PROJECT_DATABASE_REFERENCE.md#master-admin-payments) | 23 | 9 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-dataset.helper.ts#L20) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.ts#L66) |
| 25 | [admin_profile_settings](PROJECT_DATABASE_REFERENCE.md#master-admin-profile-settings) | 19 | 2 | [FROM](../src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.ts#L47) | [INSERT](../src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.ts#L42) |
| 26 | [admin_referral_payout_vouchers](PROJECT_DATABASE_REFERENCE.md#master-admin-referral-payout-vouchers) | 17 | 0 | [FROM](../src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-audit.helper.ts#L16) | [UPDATE](../src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-write.helper.ts#L138) |
| 27 | [admin_referrals](PROJECT_DATABASE_REFERENCE.md#master-admin-referrals) | 13 | 0 | [FROM](../src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-audit.helper.ts#L28) | [UPDATE](../src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-write.helper.ts#L143) |
| 28 | [admin_refunds](PROJECT_DATABASE_REFERENCE.md#master-admin-refunds) | 25 | 3 | [FROM](../src/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-ledger.helper.ts#L27) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-graduate.helper.ts#L79) |
| 29 | [admin_seats](PROJECT_DATABASE_REFERENCE.md#master-admin-seats) | 13 | 12 | [FROM](../src/core/feature-governance/core-quota-policy.service.ts#L56) | [UPDATE](../src/core/scheduler/core-member-auto-suspend-sweep.helper.ts#L63) |
| 30 | [admin_security_deposits](PROJECT_DATABASE_REFERENCE.md#master-admin-security-deposits) | 17 | 4 | [FROM](../src/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-audit.helper.ts#L20) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.ts#L74) |
| 31 | [admin_security_fraud_alerts](PROJECT_DATABASE_REFERENCE.md#master-admin-security-fraud-alerts) | 17 | 0 | [FROM](../src/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-read.repository.ts#L59) | [INSERT](../src/core/event-infrastructure/services/core-admin-fraud-alert-projector.service.ts#L82) |
| 32 | [admin_security_policies](PROJECT_DATABASE_REFERENCE.md#master-admin-security-policies) | 10 | 2 | [FROM](../src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.ts#L143) | [UPDATE](../src/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security.repository.ts#L55) |
| 33 | [admin_shifts](PROJECT_DATABASE_REFERENCE.md#master-admin-shifts) | 14 | 11 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-dataset.helper.ts#L22) | [UPDATE](../src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.ts#L48) |
| 34 | [admin_staff](PROJECT_DATABASE_REFERENCE.md#master-admin-staff) | 20 | 13 | [FROM](../src/core/feature-governance/core-quota-policy.service.ts#L55) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-audit-outbox.helpers.ts#L25) |
| 35 | [admin_staff_attendance](PROJECT_DATABASE_REFERENCE.md#master-admin-staff-attendance) | 17 | 0 | [FROM](../src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.ts#L56) | [INSERT](../src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.ts#L81) |
| 36 | [admin_staff_leave_requests](PROJECT_DATABASE_REFERENCE.md#master-admin-staff-leave-requests) | 14 | 0 | [FROM](../src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.ts#L123) | [INSERT](../src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.ts#L144) |
| 37 | [admin_staff_payrolls](PROJECT_DATABASE_REFERENCE.md#master-admin-staff-payrolls) | 21 | 0 | [FROM](../src/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-read.repository.ts#L43) | [INSERT](../src/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-write.repository.ts#L37) |
| 38 | [admin_staff_roster_slots](PROJECT_DATABASE_REFERENCE.md#master-admin-staff-roster-slots) | 11 | 0 | [FROM](../src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-read.repository.ts#L122) | [INSERT](../src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-write.repository.ts#L76) |
| 39 | [admin_support_tickets](PROJECT_DATABASE_REFERENCE.md#master-admin-support-tickets) | 24 | 7 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-attachment.helper.ts#L41) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-tenant-sync.helpers.ts#L33) |
| 40 | [admin_whatsapp_logs](PROJECT_DATABASE_REFERENCE.md#master-admin-whatsapp-logs) | 16 | 0 | [FROM](../src/core/notifications/services/core-external-notification-dispatcher.service.ts#L34) | [UPDATE](../src/core/notifications/services/core-external-notification-dispatcher.service.ts#L37) |
| 41 | [admin_whatsapp_templates](PROJECT_DATABASE_REFERENCE.md#master-admin-whatsapp-templates) | 13 | 37 | [FROM](../src/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates-read.repository.ts#L82) | [UPDATE](../src/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.ts#L62) |
| 42 | [audit_logs](PROJECT_DATABASE_REFERENCE.md#master-audit-logs) | 17 | 662 | [FROM](../src/core/scheduler/core-scheduler-sweeps.helper.ts#L136) | [INSERT](../src/core/scheduler/core-background-scheduler.service.ts#L263) |
| 43 | [branch_manager_assignments](PROJECT_DATABASE_REFERENCE.md#master-branch-manager-assignments) | 10 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-sql.helper.ts#L40) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-conditional-write.repository.ts#L63) |
| 44 | [branches](PROJECT_DATABASE_REFERENCE.md#master-branches) | 24 | 6 | [FROM](../src/core/feature-governance/core-feature-entitlement.guard.ts#L88) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-conditional-write.repository.ts#L38) |
| 45 | [events_log](PROJECT_DATABASE_REFERENCE.md#master-events-log) | 10 | 32 | [JOIN](../src/core/event-infrastructure/repositories/core-resource-change-dead-letter.repository.ts#L29) | [INSERT](../src/core/event-infrastructure/repositories/core-resource-change-outbox.repository.ts#L39) |
| 46 | [feature_definitions](PROJECT_DATABASE_REFERENCE.md#master-feature-definitions) | 12 | 0 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-snapshot-read.repository.ts#L49) | — |
| 47 | [idempotency_keys](PROJECT_DATABASE_REFERENCE.md#master-idempotency-keys) | 12 | 316 | [FROM](../src/core/idempotency/repositories/core-idempotency-transaction.repository.ts#L79) | [INSERT](../src/core/idempotency/repositories/core-idempotency-transaction.repository.ts#L76) |
| 48 | [integration_diagnostic_events](PROJECT_DATABASE_REFERENCE.md#master-integration-diagnostic-events) | 10 | 0 | — | — |
| 49 | [ledger_entries](PROJECT_DATABASE_REFERENCE.md#master-ledger-entries) | 13 | 90 | [FROM](../src/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-graduate.helper.ts#L67) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-write.helper.ts#L99) |
| 50 | [libraries](PROJECT_DATABASE_REFERENCE.md#master-libraries) | 21 | 6 | [FROM](../src/core/feature-governance/core-feature-entitlement.service.ts#L192) | [INSERT](../src/core/tenant-registry/repositories/core-library-draft.repository.ts#L93) |
| 51 | [manager_admission_groups](PROJECT_DATABASE_REFERENCE.md#master-manager-admission-groups) | 16 | 1 | [FROM](../src/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-mid.repository.ts#L45) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.ts#L53) |
| 52 | [manager_alumni_records](PROJECT_DATABASE_REFERENCE.md#master-manager-alumni-records) | 16 | 0 | [FROM](../src/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-audit.helper.ts#L21) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory.repository.ts#L128) |
| 53 | [manager_asset_maintenance_logs](PROJECT_DATABASE_REFERENCE.md#master-manager-asset-maintenance-logs) | 16 | 0 | [FROM](../src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L125) | [INSERT](../src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.ts#L65) |
| 54 | [manager_fines](PROJECT_DATABASE_REFERENCE.md#master-manager-fines) | 17 | 0 | [FROM](../src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-write.helper.ts#L143) | [INSERT](../src/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-lost-key.helper.ts#L125) |
| 55 | [manager_idempotency_keys](PROJECT_DATABASE_REFERENCE.md#master-manager-idempotency-keys) | 10 | 55 | [FROM](../src/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.ts#L190) | [INSERT](../src/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.ts#L209) |
| 56 | [manager_member_attendances](PROJECT_DATABASE_REFERENCE.md#master-manager-member-attendances) | 21 | 3 | [FROM](../src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L9) | [UPDATE](../src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner.repository.ts#L137) |
| 57 | [manager_member_id_cards](PROJECT_DATABASE_REFERENCE.md#master-manager-member-id-cards) | 14 | 0 | [FROM](../src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator-audit.helper.ts#L19) | [UPDATE](../src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator.repository.ts#L53) |
| 58 | [manager_member_subscriptions](PROJECT_DATABASE_REFERENCE.md#master-manager-member-subscriptions) | 18 | 11 | [FROM](../src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator-audit.helper.ts#L68) | [UPDATE](../src/core/scheduler/core-member-auto-suspend-sweep.helper.ts#L51) |
| 59 | [manager_member_trust_scores](PROJECT_DATABASE_REFERENCE.md#master-manager-member-trust-scores) | 12 | 0 | [FROM](../src/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-repositories/manager-finance-trust-scores.repository.ts#L31) | [INSERT](../src/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-audit.helper.ts#L127) |
| 60 | [manager_payment_promises](PROJECT_DATABASE_REFERENCE.md#master-manager-payment-promises) | 14 | 1 | [FROM](../src/core/scheduler/core-member-auto-suspend-sweep.helper.ts#L28) | [INSERT](../src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.ts#L82) |
| 61 | [manager_seat_allocation_history](PROJECT_DATABASE_REFERENCE.md#master-manager-seat-allocation-history) | 16 | 5 | [FROM](../src/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-read.helper.ts#L89) | [UPDATE](../src/core/scheduler/core-member-auto-suspend-sweep.helper.ts#L74) |
| 62 | [migrations](PROJECT_DATABASE_REFERENCE.md#master-migrations) | 3 | 255 | [FROM](../src/core/database/tenant-schema-migration-runner.ts#L43) | — |
| 63 | [outbox_events](PROJECT_DATABASE_REFERENCE.md#master-outbox-events) | 12 | 689 | [FROM](../src/core/event-infrastructure/repositories/core-admin-domain-dispatch.repository.ts#L67) | [INSERT](../src/core/scheduler/core-background-scheduler.service.ts#L180) |
| 64 | [password_reset_otps](PROJECT_DATABASE_REFERENCE.md#master-password-reset-otps) | 13 | 1 | [FROM](../src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-read.repository.ts#L62) | [UPDATE](../src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-write.repository.ts#L53) |
| 65 | [permission_role_assignments](PROJECT_DATABASE_REFERENCE.md#master-permission-role-assignments) | 6 | 130 | [FROM](../src/core/authorization/repositories/core-authorization-grant-read.repository.ts#L27) | — |
| 66 | [permissions](PROJECT_DATABASE_REFERENCE.md#master-permissions) | 8 | 130 | [FROM](../src/core/host/services/core-host-readiness.service.ts#L47) | — |
| 67 | [public_auth_registrations](PROJECT_DATABASE_REFERENCE.md#master-public-auth-registrations) | 13 | 0 | [FROM](../src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-read.repository.ts#L31) | [INSERT](../src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-write.repository.ts#L91) |
| 68 | [role_user_assignments](PROJECT_DATABASE_REFERENCE.md#master-role-user-assignments) | 9 | 24 | [FROM](../src/core/feature-governance/core-quota-policy.service.ts#L58) | [INSERT](../src/core/authorization/repositories/core-library-pending-role-assignment.repository.ts#L20) |
| 69 | [roles](PROJECT_DATABASE_REFERENCE.md#master-roles) | 11 | 3 | [JOIN](../src/core/feature-governance/core-quota-policy.service.ts#L58) | [UPDATE](../src/core/authorization/repositories/core-authorization-role-description-write.repository.ts#L16) |
| 70 | [superadmin_accounting_ledger_accounts](PROJECT_DATABASE_REFERENCE.md#master-superadmin-accounting-ledger-accounts) | 9 | 0 | — | — |
| 71 | [superadmin_accounting_ledger_entries](PROJECT_DATABASE_REFERENCE.md#master-superadmin-accounting-ledger-entries) | 8 | 0 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.ts#L115) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-write.repository.ts#L56) |
| 72 | [superadmin_accounting_ledger_journals](PROJECT_DATABASE_REFERENCE.md#master-superadmin-accounting-ledger-journals) | 10 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.ts#L95) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-write.repository.ts#L50) |
| 73 | [superadmin_api_access_api_keys](PROJECT_DATABASE_REFERENCE.md#master-superadmin-api-access-api-keys) | 16 | 0 | — | — |
| 74 | [superadmin_api_access_keys_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-api-access-keys-records) | 13 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-repositories/superadmin-api-access-keys-read.repository.ts#L94) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-repositories/superadmin-api-access-keys-read.repository.ts#L124) |
| 75 | [superadmin_api_rate_limits_api_rate_limit_policies](PROJECT_DATABASE_REFERENCE.md#master-superadmin-api-rate-limits-api-rate-limit-policies) | 11 | 0 | — | — |
| 76 | [superadmin_api_rate_limits_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-api-rate-limits-records) | 8 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-repositories/superadmin-api-rate-limits-policy.repository.ts#L96) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-repositories/superadmin-api-rate-limits-policy.repository.ts#L120) |
| 77 | [superadmin_archive_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-archive-records) | 15 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.ts#L36) | — |
| 78 | [superadmin_backup_operations_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-backup-operations-records) | 42 | 2 | [FROM](../src/core/scheduler/core-background-scheduler.service.ts#L161) | [UPDATE](../src/core/scheduler/core-background-scheduler.service.ts#L174) |
| 79 | [superadmin_billing_credit_note_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-billing-credit-note-records) | 9 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-analytics.repository.ts#L80) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-credit-note-and-payment.repository.ts#L114) |
| 80 | [superadmin_billing_credit_notes](PROJECT_DATABASE_REFERENCE.md#master-superadmin-billing-credit-notes) | 12 | 0 | — | — |
| 81 | [superadmin_billing_failure_policies](PROJECT_DATABASE_REFERENCE.md#master-superadmin-billing-failure-policies) | 9 | 0 | [FROM](../src/core/scheduler/core-background-scheduler.service.ts#L234) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-tx.helpers.ts#L43) |
| 82 | [superadmin_billing_invoice_items](PROJECT_DATABASE_REFERENCE.md#master-superadmin-billing-invoice-items) | 12 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-promotion-basis.repository.ts#L25) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-write.repository.ts#L28) |
| 83 | [superadmin_billing_invoices](PROJECT_DATABASE_REFERENCE.md#master-superadmin-billing-invoices) | 25 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-promotion-basis.repository.ts#L21) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-write.repository.ts#L27) |
| 84 | [superadmin_billing_invoices_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-billing-invoices-records) | 40 | 6 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-dataset.helper.ts#L28) | [UPDATE](../src/core/scheduler/core-background-scheduler.service.ts#L241) |
| 85 | [superadmin_billing_payment_receipts](PROJECT_DATABASE_REFERENCE.md#master-superadmin-billing-payment-receipts) | 15 | 0 | — | — |
| 86 | [superadmin_communication_notices_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-communication-notices-records) | 17 | 7 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview.repository.ts#L51) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview.repository.ts#L18) |
| 87 | [superadmin_data_archival_policies_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-data-archival-policies-records) | 25 | 0 | [FROM](../src/core/scheduler/core-scheduler-sweeps.helper.ts#L123) | [UPDATE](../src/core/scheduler/core-scheduler-sweeps.helper.ts#L131) |
| 88 | [superadmin_export_management_jobs](PROJECT_DATABASE_REFERENCE.md#master-superadmin-export-management-jobs) | 15 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-read.repository.ts#L155) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store.repository.ts#L89) |
| 89 | [superadmin_features_overview_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-features-overview-records) | 16 | 4 | [FROM](../src/core/feature-governance/core-feature-entitlement.service.ts#L149) | [UPDATE](../src/core/feature-governance/core-plan-capability-sync.helper.ts#L43) |
| 90 | [superadmin_features_tenant_overrides_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-features-tenant-overrides-records) | 14 | 4 | [FROM](../src/core/feature-governance/core-feature-entitlement.service.ts#L169) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.ts#L87) |
| 91 | [superadmin_import_migration_batches](PROJECT_DATABASE_REFERENCE.md#master-superadmin-import-migration-batches) | 20 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-read.repository.ts#L156) | — |
| 92 | [superadmin_import_migration_errors](PROJECT_DATABASE_REFERENCE.md#master-superadmin-import-migration-errors) | 9 | 0 | — | — |
| 93 | [superadmin_integration_entitlements_plan_provider_entitlements](PROJECT_DATABASE_REFERENCE.md#master-superadmin-integration-entitlements-plan-provider-entitlements) | 8 | 0 | — | — |
| 94 | [superadmin_integration_entitlements_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-integration-entitlements-records) | 6 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.ts#L79) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.ts#L109) |
| 95 | [superadmin_integrations_integration_providers](PROJECT_DATABASE_REFERENCE.md#master-superadmin-integrations-integration-providers) | 13 | 0 | — | — |
| 96 | [superadmin_integrations_logs_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-integrations-logs-records) | 13 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-repositories/superadmin-integrations-logs-store.repository.ts#L116) | — |
| 97 | [superadmin_integrations_providers_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-integrations-providers-records) | 9 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.ts#L67) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-repositories/superadmin-integrations-providers-read.repository.ts#L134) |
| 98 | [superadmin_legal_holds](PROJECT_DATABASE_REFERENCE.md#master-superadmin-legal-holds) | 7 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.ts#L156) | — |
| 99 | [superadmin_libraries_onboarding_setups](PROJECT_DATABASE_REFERENCE.md#master-superadmin-libraries-onboarding-setups) | 16 | 2 | — | — |
| 100 | [superadmin_messaging_tenant_wallets](PROJECT_DATABASE_REFERENCE.md#master-superadmin-messaging-tenant-wallets) | 7 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.ts#L39) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.ts#L137) |
| 101 | [superadmin_navigation_shell_alert_reads](PROJECT_DATABASE_REFERENCE.md#master-superadmin-navigation-shell-alert-reads) | 3 | 0 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell-read.repository.ts#L87) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell.repository.ts#L107) |
| 102 | [superadmin_navigation_shell_alerts](PROJECT_DATABASE_REFERENCE.md#master-superadmin-navigation-shell-alerts) | 7 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell-read.repository.ts#L86) | — |
| 103 | [superadmin_navigation_shell_preferences](PROJECT_DATABASE_REFERENCE.md#master-superadmin-navigation-shell-preferences) | 4 | 2 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell-read.repository.ts#L51) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell.repository.ts#L66) |
| 104 | [superadmin_notifications_delivery_logs_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-notifications-delivery-logs-records) | 6 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-repositories/superadmin-notifications-delivery-logs.repository.ts#L77) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-write.helpers.ts#L25) |
| 105 | [superadmin_notifications_dispatch_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-notifications-dispatch-records) | 23 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.ts#L64) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.ts#L136) |
| 106 | [superadmin_notifications_templates_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-notifications-templates-records) | 13 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates.repository.ts#L47) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates.repository.ts#L82) |
| 107 | [superadmin_plan_feature_entitlements](PROJECT_DATABASE_REFERENCE.md#master-superadmin-plan-feature-entitlements) | 11 | 0 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-snapshot-read.repository.ts#L51) | — |
| 108 | [superadmin_plans_promotion_redemptions](PROJECT_DATABASE_REFERENCE.md#master-superadmin-plans-promotion-redemptions) | 7 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-bootstrap.repository.ts#L116) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-bootstrap.repository.ts#L150) |
| 109 | [superadmin_platform_feature_defaults](PROJECT_DATABASE_REFERENCE.md#master-superadmin-platform-feature-defaults) | 10 | 0 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-snapshot-read.repository.ts#L50) | — |
| 110 | [superadmin_restore_operations_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-restore-operations-records) | 10 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-read.repository.ts#L46) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-store.repository.ts#L102) |
| 111 | [superadmin_retention_rules](PROJECT_DATABASE_REFERENCE.md#master-superadmin-retention-rules) | 13 | 0 | [FROM](../src/core/scheduler/core-scheduler-sweeps.helper.ts#L144) | [UPDATE](../src/core/scheduler/core-scheduler-sweeps.helper.ts#L148) |
| 112 | [superadmin_saas_plans](PROJECT_DATABASE_REFERENCE.md#master-superadmin-saas-plans) | 29 | 7 | [JOIN](../src/core/feature-governance/core-feature-entitlement.service.ts#L204) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.ts#L78) |
| 113 | [superadmin_saas_promotions](PROJECT_DATABASE_REFERENCE.md#master-superadmin-saas-promotions) | 15 | 5 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-bootstrap.repository.ts#L117) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.ts#L139) |
| 114 | [superadmin_saas_subscriptions](PROJECT_DATABASE_REFERENCE.md#master-superadmin-saas-subscriptions) | 19 | 4 | [FROM](../src/core/feature-governance/core-feature-entitlement.service.ts#L195) | [UPDATE](../src/core/scheduler/core-background-scheduler.service.ts#L255) |
| 115 | [superadmin_security_account_elevations](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-account-elevations) | 5 | 0 | — | — |
| 116 | [superadmin_security_account_locks](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-account-locks) | 5 | 0 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-query.helpers.ts#L40) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.ts#L117) |
| 117 | [superadmin_security_active_sessions_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-active-sessions-records) | 11 | 0 | — | — |
| 118 | [superadmin_security_audit_logs_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-audit-logs-records) | 7 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-repositories/superadmin-security-audit-logs.repository.ts#L120) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.ts#L156) |
| 119 | [superadmin_security_ip_firewall_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-ip-firewall-records) | 7 | 7 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.ts#L43) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-read.repository.ts#L98) |
| 120 | [superadmin_security_ip_rules](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-ip-rules) | 9 | 0 | — | — |
| 121 | [superadmin_security_login_policies](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-login-policies) | 11 | 0 | — | — |
| 122 | [superadmin_security_login_policy_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-login-policy-records) | 22 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.ts#L58) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.ts#L76) |
| 123 | [superadmin_security_mfa_policies](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-mfa-policies) | 13 | 0 | — | — |
| 124 | [superadmin_security_mfa_policy_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-mfa-policy-records) | 20 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.ts#L45) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-read.repository.ts#L59) |
| 125 | [superadmin_security_password_policies](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-password-policies) | 12 | 0 | — | — |
| 126 | [superadmin_security_password_policy_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-password-policy-records) | 11 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-read.repository.ts#L47) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-read.repository.ts#L68) |
| 127 | [superadmin_security_threat_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-threat-records) | 13 | 0 | — | — |
| 128 | [superadmin_security_threats_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-security-threats-records) | 16 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.ts#L44) | — |
| 129 | [superadmin_settings_branding_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-settings-branding-records) | 9 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-read.repository.ts#L47) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-read.repository.ts#L68) |
| 130 | [superadmin_settings_branding_settings](PROJECT_DATABASE_REFERENCE.md#master-superadmin-settings-branding-settings) | 9 | 0 | — | — |
| 131 | [superadmin_settings_general_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-settings-general-records) | 19 | 1 | [FROM](../src/core/scheduler/core-scheduler-sweeps.helper.ts#L36) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-read.repository.ts#L65) |
| 132 | [superadmin_settings_library_config_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-settings-library-config-records) | 27 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.ts#L48) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.ts#L65) |
| 133 | [superadmin_settings_library_configuration_defaults](PROJECT_DATABASE_REFERENCE.md#master-superadmin-settings-library-configuration-defaults) | 22 | 0 | — | — |
| 134 | [superadmin_settings_platform_settings](PROJECT_DATABASE_REFERENCE.md#master-superadmin-settings-platform-settings) | 26 | 0 | — | — |
| 135 | [superadmin_subscriptions_overview_history](PROJECT_DATABASE_REFERENCE.md#master-superadmin-subscriptions-overview-history) | 10 | 4 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.ts#L174) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.ts#L43) |
| 136 | [superadmin_subscriptions_overview_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-subscriptions-overview-records) | 25 | 3 | — | — |
| 137 | [superadmin_support_ticket_attachments](PROJECT_DATABASE_REFERENCE.md#master-superadmin-support-ticket-attachments) | 11 | 0 | — | — |
| 138 | [superadmin_support_ticket_escalations](PROJECT_DATABASE_REFERENCE.md#master-superadmin-support-ticket-escalations) | 7 | 0 | — | — |
| 139 | [superadmin_support_ticket_messages](PROJECT_DATABASE_REFERENCE.md#master-superadmin-support-ticket-messages) | 10 | 0 | — | — |
| 140 | [superadmin_support_tickets](PROJECT_DATABASE_REFERENCE.md#master-superadmin-support-tickets) | 22 | 0 | — | — |
| 141 | [superadmin_support_tickets_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-support-tickets-records) | 26 | 11 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-access-lease.helper.ts#L106) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-access-lease.helper.ts#L142) |
| 142 | [superadmin_system_health_overview_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-system-health-overview-records) | 10 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.ts#L96) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.ts#L138) |
| 143 | [superadmin_tenant_feature_overrides](PROJECT_DATABASE_REFERENCE.md#master-superadmin-tenant-feature-overrides) | 12 | 0 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-snapshot-read.repository.ts#L52) | — |
| 144 | [superadmin_users_directory_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-users-directory-records) | 14 | 12 | [JOIN](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-query.helpers.ts#L39) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.ts#L100) |
| 145 | [superadmin_users_roles_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-users-roles-records) | 11 | 1 | — | — |
| 146 | [superadmin_webhook_deliveries_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-webhook-deliveries-records) | 13 | 0 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.ts#L70) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-repositories/superadmin-webhook-deliveries-retries.repository.ts#L125) |
| 147 | [superadmin_webhook_deliveries_webhook_deliveries](PROJECT_DATABASE_REFERENCE.md#master-superadmin-webhook-deliveries-webhook-deliveries) | 14 | 0 | — | — |
| 148 | [superadmin_webhook_deliveries_webhook_delivery_attempts](PROJECT_DATABASE_REFERENCE.md#master-superadmin-webhook-deliveries-webhook-delivery-attempts) | 7 | 0 | — | — |
| 149 | [superadmin_webhooks_endpoints_records](PROJECT_DATABASE_REFERENCE.md#master-superadmin-webhooks-endpoints-records) | 12 | 1 | [FROM](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.ts#L81) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.ts#L113) |
| 150 | [superadmin_webhooks_webhook_endpoints](PROJECT_DATABASE_REFERENCE.md#master-superadmin-webhooks-webhook-endpoints) | 11 | 0 | — | — |
| 151 | [support_access_grants](PROJECT_DATABASE_REFERENCE.md#master-support-access-grants) | 13 | 1 | [FROM](../src/core/authorization/repositories/core-authorization-grant-read.repository.ts#L70) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-access-lease.helper.ts#L114) |
| 152 | [tenant_database_registries](PROJECT_DATABASE_REFERENCE.md#master-tenant-database-registries) | 11 | 0 | [FROM](../src/core/tenant-registry/repositories/core-library-draft.repository.ts#L123) | [INSERT](../src/core/tenant-registry/repositories/core-master-tenant-registry.repository.ts#L72) |
| 153 | [tenant_provisioning_attempts](PROJECT_DATABASE_REFERENCE.md#master-tenant-provisioning-attempts) | 8 | 0 | — | [INSERT](../src/core/tenant-registry/repositories/core-master-tenant-registry.repository.ts#L68) |
| 154 | [user_invitations](PROJECT_DATABASE_REFERENCE.md#master-user-invitations) | 10 | 0 | [FROM](../src/core/identity/repositories/core-identity-invitation-proof.repository.ts#L25) | [INSERT](../src/core/identity/repositories/core-identity-library-invitation.repository.ts#L38) |
| 155 | [user_login_attempts](PROJECT_DATABASE_REFERENCE.md#master-user-login-attempts) | 11 | 351 | [FROM](../src/core/identity/repositories/core-identity-security-history.repository.ts#L11) | [INSERT](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.ts#L92) |
| 156 | [user_mfa_enrollments](PROJECT_DATABASE_REFERENCE.md#master-user-mfa-enrollments) | 10 | 2 | [FROM](../src/core/identity/repositories/core-identity-account-read.repository.ts#L19) | [UPDATE](../src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.ts#L131) |
| 157 | [user_sessions](PROJECT_DATABASE_REFERENCE.md#master-user-sessions) | 16 | 156 | [FROM](../src/core/identity/repositories/core-identity-account-read.repository.ts#L19) | [UPDATE](../src/core/identity/repositories/core-identity-session-revoke.repository.ts#L11) |
| 158 | [users](PROJECT_DATABASE_REFERENCE.md#master-users) | 20 | 71 | [FROM](../src/core/tenant-registry/repositories/core-master-tenant-registry.repository.ts#L133) | [UPDATE](../src/core/identity/repositories/core-identity-admin-profile-write.repository.ts#L17) |

## 8. Same spelling index

908 distinct column names mein 245 names multiple tables mein hain, total 1613 column occurrences. Ye duplicate bugs ki count nahi hai. Example ke liye email wali row ke numbers section 7 ki tables hain. Different spelling wale relationships ke liye sections 1–5 dekho.

| Column | Tables | Table numbers |
|---|---:|---|
| `accent_color` | 2 | 129, 130 |
| `accept_bank` | 2 | 132, 133 |
| `accept_card` | 2 | 132, 133 |
| `accept_cash` | 2 | 132, 133 |
| `accept_upi` | 2 | 132, 133 |
| `account_id` | 3 | 49, 71, 122 |
| `action` | 2 | 98, 119 |
| `active` | 4 | 33, 106, 112, 113 |
| `actor_id` | 13 | 42, 47, 55, 78, 87, 98, 101, 103, 110, 117, 118, 135, 138 |
| `actor_role` | 2 | 42, 78 |
| `address` | 4 | 18, 44, 50, 99 |
| `aggregate_id` | 2 | 45, 63 |
| `allowed` | 3 | 93, 94, 107 |
| `amount_minor` | 9 | 11, 17, 24, 26, 54, 79, 80, 83, 85 |
| `amount_minor_units` | 2 | 49, 71 |
| `api_config` | 2 | 131, 134 |
| `app_name` | 2 | 132, 133 |
| `approved_at` | 2 | 7, 11 |
| `approved_by` | 2 | 7, 11 |
| `attempt_count` | 4 | 63, 64, 146, 147 |
| `attendance_date` | 2 | 35, 56 |
| `auto_purge_schedule` | 2 | 87, 111 |
| `auto_renewal` | 2 | 114, 136 |
| `billing_address` | 2 | 83, 84 |
| `billing_cycle` | 4 | 83, 84, 114, 136 |
| `body` | 2 | 41, 139 |
| `branch_applicability` | 2 | 6, 19 |
| `branch_id` | 46 | 1, 2, 3, 4, 5, 7, 8, 9, 11, 13, 14, 16, 17, 18, 21, 23, 24, 26, 27, 28, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39, 40, 43, 49, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 88, 90 |
| `branch_ref_id` | 2 | 68, 143 |
| `browser` | 2 | 155, 157 |
| `burst_limit` | 2 | 75, 76 |
| `capacity` | 2 | 33, 44 |
| `category` | 19 | 1, 3, 5, 17, 18, 23, 39, 41, 46, 86, 89, 95, 96, 97, 105, 106, 127, 140, 141 |
| `channel` | 2 | 16, 104 |
| `channels` | 2 | 21, 105 |
| `city` | 3 | 44, 50, 99 |
| `code` | 4 | 6, 44, 50, 113 |
| `consumed_at` | 2 | 64, 154 |
| `contact` | 2 | 84, 141 |
| `contact_email` | 3 | 25, 50, 83 |
| `contact_phone` | 3 | 25, 50, 83 |
| `created_at` | 126 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 77, 78, 79, 80, 82, 83, 85, 86, 88, 91, 92, 93, 95, 98, 99, 102, 103, 105, 107, 108, 109, 110, 111, 112, 113, 114, 117, 119, 120, 121, 123, 125, 127, 130, 133, 134, 137, 138, 139, 140, 141, 143, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158 |
| `created_by_id` | 2 | 21, 99 |
| `created_by_name` | 2 | 21, 39 |
| `credit_note_number` | 2 | 79, 80 |
| `currency` | 39 | 1, 6, 7, 10, 11, 13, 17, 18, 19, 24, 26, 27, 28, 30, 33, 34, 37, 49, 51, 52, 53, 54, 58, 60, 70, 71, 72, 79, 80, 82, 83, 85, 112, 113, 114, 131, 133, 134, 136 |
| `daily_quota` | 2 | 75, 76 |
| `days_before` | 2 | 132, 133 |
| `deduction_amount_minor` | 2 | 28, 30 |
| `default_language` | 2 | 131, 134 |
| `deleted_at` | 126 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 46, 50, 51, 52, 53, 54, 56, 57, 58, 59, 60, 61, 64, 65, 66, 67, 68, 69, 70, 73, 74, 75, 76, 77, 78, 81, 82, 83, 84, 86, 87, 89, 90, 93, 94, 95, 96, 97, 99, 100, 102, 104, 105, 106, 107, 109, 110, 111, 112, 113, 114, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 139, 140, 141, 142, 143, 144, 145, 146, 147, 149, 150, 156, 157, 158 |
| `deposit_amount_minor` | 2 | 30, 52 |
| `description` | 19 | 5, 11, 39, 46, 66, 69, 82, 87, 89, 102, 106, 111, 113, 128, 140, 141, 145, 149, 150 |
| `detected_at` | 2 | 127, 128 |
| `device` | 3 | 42, 155, 157 |
| `direction` | 4 | 48, 49, 71, 96 |
| `discount_minor` | 3 | 51, 58, 83 |
| `discount_percent` | 3 | 113, 114, 136 |
| `dispatch_mode` | 2 | 40, 41 |
| `display_name` | 4 | 130, 137, 144, 158 |
| `due_date` | 3 | 54, 83, 84 |
| `duration_days` | 2 | 19, 61 |
| `duration_label` | 2 | 19, 52 |
| `email` | 11 | 18, 34, 44, 67, 84, 122, 124, 136, 141, 144, 158 |
| `enable_auto_restore` | 2 | 132, 133 |
| `enable_auto_suspend` | 2 | 132, 133 |
| `enable_late_fees` | 2 | 132, 133 |
| `enabled` | 6 | 2, 78, 97, 123, 124, 149 |
| `endpoint` | 2 | 55, 96 |
| `enforce_ip_allowlist` | 2 | 75, 76 |
| `enquiry_id` | 2 | 9, 18 |
| `enrolled_at` | 2 | 124, 156 |
| `enterprise_plan_allowed` | 2 | 89, 109 |
| `entity_type` | 5 | 31, 77, 87, 91, 111 |
| `environment` | 2 | 95, 97 |
| `error_code` | 4 | 92, 147, 148, 153 |
| `error_message` | 3 | 40, 92, 146 |
| `escalated_to` | 2 | 138, 141 |
| `event_id` | 3 | 45, 63, 147 |
| `event_type` | 3 | 45, 63, 146 |
| `evidence_digest` | 2 | 80, 85 |
| `expires_at` | 14 | 47, 55, 64, 68, 73, 90, 113, 114, 115, 136, 143, 151, 154, 157 |
| `expiry_date` | 3 | 14, 18, 57 |
| `failure_reason` | 3 | 84, 105, 155 |
| `favicon_url` | 2 | 131, 134 |
| `feature_id` | 3 | 107, 109, 143 |
| `force_logout` | 2 | 121, 122 |
| `global_ip_allowlist` | 2 | 75, 76 |
| `grace_period_days` | 4 | 114, 123, 133, 136 |
| `granted_at` | 2 | 17, 151 |
| `gst` | 2 | 84, 99 |
| `icon` | 2 | 23, 41 |
| `id` | 141 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 90, 91, 92, 93, 94, 95, 96, 98, 99, 102, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 118, 119, 120, 121, 123, 125, 127, 128, 130, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158 |
| `idempotency_key` | 5 | 47, 55, 67, 105, 108 |
| `invoice_id` | 4 | 79, 80, 82, 85 |
| `invoice_number` | 2 | 83, 84 |
| `ip_address` | 5 | 31, 42, 117, 155, 157 |
| `ip_allowlist` | 3 | 32, 73, 74 |
| `is_active` | 3 | 10, 78, 150 |
| `is_enabled` | 3 | 87, 95, 111 |
| `is_read` | 3 | 22, 23, 105 |
| `is_system_role` | 2 | 69, 145 |
| `is_temporary_password` | 2 | 144, 158 |
| `journal_id` | 4 | 49, 71, 80, 85 |
| `justification` | 2 | 115, 151 |
| `key_hash` | 2 | 73, 74 |
| `key_prefix` | 2 | 73, 74 |
| `kind` | 2 | 15, 78 |
| `last_attempt_at` | 2 | 146, 147 |
| `last_broadcast_at` | 2 | 21, 86 |
| `last_delivered_at` | 2 | 149, 150 |
| `last_run_at` | 2 | 87, 111 |
| `last_used_at` | 2 | 73, 74 |
| `latency_ms` | 2 | 48, 96 |
| `library_id` | 88 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 49, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 67, 68, 70, 71, 72, 74, 77, 78, 79, 80, 82, 83, 84, 85, 88, 91, 99, 100, 108, 114, 136, 140, 141, 143, 144, 149, 151, 152, 153, 154, 155 |
| `library_name` | 7 | 25, 67, 99, 129, 132, 133, 136 |
| `library_timezone` | 2 | 132, 133 |
| `location` | 3 | 117, 128, 157 |
| `locked_at` | 3 | 116, 122, 158 |
| `locker_id` | 2 | 18, 61 |
| `logo_file_name` | 2 | 129, 132 |
| `logo_url` | 5 | 25, 44, 50, 129, 132 |
| `manager_name` | 3 | 4, 7, 31 |
| `master_user_id` | 2 | 18, 34 |
| `max_attempts` | 3 | 64, 146, 147 |
| `max_failed` | 2 | 121, 122 |
| `max_retries` | 2 | 81, 105 |
| `max_uses` | 2 | 6, 113 |
| `member_id` | 16 | 3, 5, 16, 17, 24, 28, 30, 40, 52, 54, 56, 57, 58, 59, 60, 61 |
| `message` | 4 | 21, 23, 86, 105 |
| `messages` | 2 | 39, 141 |
| `metadata` | 2 | 88, 91 |
| `method` | 6 | 48, 84, 96, 123, 124, 156 |
| `mfa_enabled` | 2 | 124, 158 |
| `mode` | 3 | 11, 24, 26 |
| `module_id` | 2 | 89, 90 |
| `module_key` | 2 | 66, 89 |
| `name` | 21 | 1, 8, 10, 18, 19, 33, 34, 44, 46, 50, 62, 69, 73, 78, 89, 95, 97, 106, 112, 124, 145 |
| `net_amount_minor` | 2 | 37, 85 |
| `new_value` | 2 | 31, 42 |
| `next_run_at` | 2 | 87, 111 |
| `notes` | 8 | 1, 8, 11, 26, 28, 60, 95, 97 |
| `occurred_at` | 12 | 42, 45, 48, 72, 80, 85, 96, 98, 118, 135, 153, 155 |
| `old_value` | 2 | 31, 42 |
| `operation` | 3 | 42, 118, 135 |
| `override_status` | 2 | 90, 143 |
| `owner_name` | 2 | 50, 67 |
| `payload` | 2 | 45, 63 |
| `payment_id` | 2 | 28, 54 |
| `payment_method` | 3 | 28, 37, 85 |
| `phone` | 11 | 3, 8, 18, 34, 44, 67, 84, 136, 141, 144, 158 |
| `plan_code` | 2 | 76, 94 |
| `plan_id` | 7 | 18, 51, 58, 93, 107, 114, 136 |
| `plan_name` | 3 | 24, 84, 136 |
| `platform_default` | 2 | 89, 109 |
| `platform_logo_url` | 2 | 131, 134 |
| `platform_name` | 2 | 131, 134 |
| `policy_key` | 3 | 122, 124, 126 |
| `portal_scope` | 2 | 89, 90 |
| `post_retention_action` | 2 | 87, 111 |
| `postal_code` | 2 | 44, 50 |
| `primary_color` | 4 | 129, 130, 132, 133 |
| `priority` | 8 | 5, 21, 23, 39, 86, 105, 140, 141 |
| `professional_plan_allowed` | 2 | 89, 109 |
| `provider_id` | 2 | 48, 93 |
| `provider_key` | 5 | 85, 94, 95, 96, 97 |
| `published_at` | 2 | 21, 63 |
| `rate_limit_rpm` | 2 | 73, 74 |
| `read_at` | 3 | 20, 22, 101 |
| `reason` | 24 | 3, 17, 28, 36, 42, 43, 61, 78, 79, 80, 87, 88, 90, 98, 110, 116, 119, 120, 122, 127, 128, 135, 138, 143 |
| `receipt_number` | 4 | 17, 24, 28, 49 |
| `recurring_amount_minor` | 2 | 114, 136 |
| `rejection_reason` | 2 | 11, 28 |
| `remark` | 2 | 9, 24 |
| `renewal_date` | 2 | 114, 136 |
| `request_id` | 3 | 42, 48, 96 |
| `requested_by` | 3 | 11, 88, 91 |
| `requests_per_minute` | 2 | 75, 76 |
| `require_numbers` | 2 | 125, 126 |
| `resolution_notes` | 3 | 39, 140, 141 |
| `resource_id` | 2 | 42, 118 |
| `resource_type` | 2 | 42, 118 |
| `response_payload` | 2 | 47, 96 |
| `retention_period_days` | 2 | 87, 111 |
| `retry_count` | 2 | 84, 105 |
| `revision` | 69 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 18, 19, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 44, 46, 50, 67, 69, 73, 75, 83, 84, 93, 99, 107, 109, 112, 113, 114, 120, 121, 123, 125, 127, 130, 133, 134, 135, 136, 140, 143, 147, 150, 152, 157, 158 |
| `revoked_at` | 5 | 64, 73, 151, 154, 157 |
| `role` | 4 | 117, 122, 124, 144 |
| `role_category` | 2 | 69, 145 |
| `role_id` | 2 | 65, 68 |
| `schema_version` | 3 | 45, 63, 152 |
| `scope` | 4 | 69, 78, 88, 145 |
| `scope_key` | 6 | 75, 121, 123, 125, 134, 151 |
| `seat_code` | 2 | 29, 30 |
| `seat_id` | 3 | 18, 56, 61 |
| `seat_number` | 2 | 5, 14 |
| `secondary_color` | 2 | 132, 133 |
| `secret_ref` | 2 | 150, 156 |
| `sent_at` | 3 | 104, 105, 139 |
| `session_timeout_minutes` | 2 | 32, 121 |
| `severity` | 4 | 31, 92, 127, 128 |
| `sha256_checksum` | 2 | 78, 88 |
| `shift_id` | 5 | 18, 29, 56, 58, 61 |
| `shift_name` | 3 | 7, 24, 35 |
| `shift_type` | 2 | 35, 38 |
| `size_bytes` | 4 | 77, 78, 88, 137 |
| `sms_credits` | 2 | 100, 112 |
| `snapshot_id` | 2 | 78, 110 |
| `source_id` | 2 | 49, 72 |
| `source_ip` | 2 | 127, 128 |
| `source_type` | 2 | 49, 72 |
| `staff_id` | 4 | 35, 36, 37, 38 |
| `starter_plan_allowed` | 2 | 89, 109 |
| `starts_at` | 3 | 43, 114, 136 |
| `state` | 2 | 44, 50 |
| `status` | 65 | 1, 3, 4, 5, 6, 7, 8, 11, 14, 17, 18, 19, 21, 24, 28, 29, 30, 34, 35, 36, 37, 39, 40, 44, 47, 50, 51, 53, 54, 56, 57, 58, 60, 61, 63, 67, 70, 73, 74, 78, 84, 86, 87, 88, 91, 95, 104, 105, 110, 114, 117, 124, 127, 128, 136, 140, 141, 144, 146, 152, 153, 155, 156, 157, 158 |
| `status_code` | 5 | 48, 96, 146, 147, 148 |
| `step_up_auth` | 2 | 123, 124 |
| `storage_ref` | 2 | 77, 137 |
| `student_name` | 2 | 3, 5 |
| `subject` | 4 | 5, 39, 140, 141 |
| `subscription_id` | 3 | 83, 108, 135 |
| `summary` | 2 | 77, 87 |
| `support_email` | 3 | 4, 131, 134 |
| `support_phone` | 3 | 4, 131, 134 |
| `tagline` | 2 | 129, 130 |
| `target_roles` | 3 | 21, 23, 86 |
| `target_storage_tier` | 2 | 87, 111 |
| `tax_registration_number` | 2 | 50, 83 |
| `temporary_expiry_allowed` | 2 | 69, 145 |
| `tenant_name` | 3 | 87, 90, 141 |
| `ticket_id` | 4 | 137, 138, 139, 151 |
| `times_changed` | 2 | 59, 60 |
| `timezone` | 3 | 50, 131, 134 |
| `title` | 8 | 21, 23, 41, 86, 87, 102, 105, 128 |
| `total_records` | 2 | 78, 91 |
| `updated_at` | 129 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 46, 47, 50, 51, 52, 53, 54, 56, 57, 58, 59, 60, 61, 63, 64, 65, 66, 67, 68, 69, 70, 73, 74, 75, 76, 77, 78, 81, 82, 83, 84, 86, 87, 88, 89, 90, 91, 93, 94, 95, 97, 99, 100, 103, 105, 106, 107, 109, 111, 112, 113, 114, 115, 116, 117, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 136, 137, 139, 140, 141, 142, 143, 144, 145, 146, 147, 149, 150, 151, 152, 154, 156, 157, 158 |
| `updated_by_id` | 6 | 21, 107, 121, 123, 125, 143 |
| `upload_restrictions` | 2 | 131, 134 |
| `url` | 2 | 149, 150 |
| `user_id` | 12 | 20, 22, 43, 64, 67, 68, 115, 116, 154, 155, 156, 157 |
| `username` | 3 | 34, 144, 158 |
| `valid_till` | 2 | 21, 86 |
| `vendor_name` | 3 | 1, 11, 53 |
| `verified_at` | 2 | 84, 152 |
