# Admin members-coupons Frozen API & Event Contract

Base path: `/api/v1/admin/members/coupons` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/members/coupons`
- **Handler**: `AdminMembersCouponsCommandController.createCoupon` → `AdminMembersCouponsService.createCoupon()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersCouponCreateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponUpdateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponsListQueryDto` (admin-members-coupons.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/members/coupons/:id`
- **Handler**: `AdminMembersCouponsCommandController.updateCoupon` → `AdminMembersCouponsService.updateCoupon()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersCouponCreateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponUpdateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponsListQueryDto` (admin-members-coupons.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `DELETE /api/v1/admin/members/coupons/:id`
- **Handler**: `AdminMembersCouponsCommandController.deleteCoupon` → `AdminMembersCouponsService.deleteCoupon()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersCouponCreateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponUpdateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponsListQueryDto` (admin-members-coupons.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/members/coupons`
- **Handler**: `AdminMembersCouponsQueryController.listCoupons` → `AdminMembersCouponsService.listCoupons()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersCouponCreateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponUpdateDto` (admin-members-coupons.dto.ts): fields not statically extractable
  - `AdminMembersCouponsListQueryDto` (admin-members-coupons.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
