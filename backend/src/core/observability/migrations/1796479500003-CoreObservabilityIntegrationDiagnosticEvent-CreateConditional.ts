// RESPONSIBILITY: Transactional, unregistered conditional DDL; fail closed on every write.
import type { MigrationInterface, QueryRunner } from 'typeorm';
export class CoreObservabilityIntegrationDiagnosticEventCreateConditional1796479500003 implements MigrationInterface {
  name = 'CoreObservabilityIntegrationDiagnosticEventCreateConditional1796479500003';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.integration_diagnostic_events (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      provider_id uuid NULL,
      occurred_at timestamptz NOT NULL,
      direction text NOT NULL,
      method text NOT NULL,
      route_template text NOT NULL,
      status_code integer NULL,
      latency_ms integer NULL,
      request_id uuid NULL,
      CONSTRAINT "PK_integration_diag" PRIMARY KEY (id),
      CONSTRAINT "FK_integration_diag_provider_id" FOREIGN KEY (provider_id) REFERENCES public.superadmin_integrations_integration_providers(id) ON DELETE RESTRICT,
      CONSTRAINT "CHK_integration_diag_direction" CHECK (direction IN ('INBOUND','OUTBOUND')),
      CONSTRAINT "CHK_integration_diag_method" CHECK (method IN ('GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS')),
      CONSTRAINT "CHK_integration_diag_route" CHECK (length(route_template) BETWEEN 1 AND 200 AND route_template ~ '^/[A-Za-z0-9_/:{}.-]*$'),
      CONSTRAINT "CHK_integration_diag_status" CHECK (status_code IS NULL OR status_code BETWEEN 100 AND 599),
      CONSTRAINT "CHK_integration_diag_latency" CHECK (latency_ms IS NULL OR latency_ms >= 0)
    )`);
    await q.query('CREATE INDEX "IDX_integration_diag_provider" ON public.integration_diagnostic_events(provider_id)');
    await q.query('CREATE INDEX "IDX_integration_diag_time" ON public.integration_diagnostic_events(occurred_at)');
    await q.query('CREATE INDEX "IDX_integration_diag_request" ON public.integration_diagnostic_events(request_id)');
    await q.query(`CREATE FUNCTION public.block_integration_diag_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER integration_diag_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.integration_diagnostic_events FOR EACH STATEMENT EXECUTE FUNCTION public.block_integration_diag_write()');
    await q.query('CREATE TRIGGER integration_diag_no_truncate BEFORE TRUNCATE ON public.integration_diagnostic_events FOR EACH STATEMENT EXECUTE FUNCTION public.block_integration_diag_write()');
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.integration_diagnostic_events IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.integration_diagnostic_events) THEN RAISE EXCEPTION 'Refusing to remove nonempty conditional table'; END IF; END; $$`);
    await q.query('DROP TABLE public.integration_diagnostic_events');
    await q.query('DROP FUNCTION public.block_integration_diag_write()');
  }
}
