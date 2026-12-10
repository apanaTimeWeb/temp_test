# Superadmin superadmin-integrations Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## integrations-logs
- Contract file: `integrations-logs/integrations-logs-backend-contract.md`
- Routes: `GET /api/v1/superadmin/integrations/logs`, `GET /api/v1/superadmin/integrations/logs/:logId`
- Emitted events: none

## integrations-overview
- Contract file: `integrations-overview/integrations-overview-backend-contract.md`
- Routes: `GET /api/v1/superadmin/integrations/overview`, `GET /api/v1/superadmin/integrations/overview/summary`
- Emitted events: none

## integrations-providers
- Contract file: `integrations-providers/integrations-providers-backend-contract.md`
- Routes: `PUT /api/v1/superadmin/integrations/providers`, `PUT /api/v1/superadmin/integrations/providers/:id`, `PATCH /api/v1/superadmin/integrations/providers/:id`, `POST /api/v1/superadmin/integrations/providers/:id/test`, `PATCH /api/v1/superadmin/integrations/providers/:id/toggle`, `GET /api/v1/superadmin/integrations/providers`
- Emitted events: none
