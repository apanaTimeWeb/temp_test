// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration for public_auth_registrations.
// FLOW: migration runner -> PublicAuthAccountRegistrationCreateTable1796600000001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PublicAuthAccountRegistrationCreateTable1796600000001 implements MigrationInterface {
  public readonly name = 'PublicAuthAccountRegistrationCreateTable1796600000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query(
      'CREATE TABLE IF NOT EXISTS public."public_auth_registrations" (\n' +
        '  "id" uuid NOT NULL,\n' +
        '  "owner_name" text NOT NULL,\n' +
        '  "library_name" text NOT NULL,\n' +
        '  "email" text NOT NULL,\n' +
        '  "phone" text NOT NULL,\n' +
        '  "status" text NOT NULL,\n' +
        '  "idempotency_key" text NOT NULL,\n' +
        '  "user_id" uuid NOT NULL,\n' +
        '  "library_id" uuid,\n' +
        '  "revision" integer NOT NULL DEFAULT 0,\n' +
        '  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n' +
        '  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n' +
        '  "deleted_at" timestamptz,\n' +
        '  CONSTRAINT "PK_public_auth_registrations" PRIMARY KEY ("id"),\n' +
        '  CONSTRAINT "UQ_public_auth_registrations_idempotency_key" UNIQUE ("idempotency_key"),\n' +
        '  CONSTRAINT "CHK_public_auth_registrations_revision" CHECK (revision >= 0),\n' +
        '  CONSTRAINT "CHK_public_auth_registrations_status" CHECK (status IN (\'PENDING_WIZARD\',\'COMPLETED\',\'CANCELLED\')),\n' +
        '  CONSTRAINT "FK_public_auth_registrations_users_user_id" FOREIGN KEY ("user_id") REFERENCES public."users" ("id") ON DELETE RESTRICT\n' +
        ')',
    );
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_public_auth_registrations_user_id" ON public."public_auth_registrations" ("user_id")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_public_auth_registrations_email" ON public."public_auth_registrations" ("email")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_public_auth_registrations_library_id" ON public."public_auth_registrations" ("library_id")');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query('LOCK TABLE public."public_auth_registrations" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"public_auth_registrations\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty public_auth_registrations; approved recovery required'; END IF; END $$");
    await queryRunner.query('DROP TABLE public."public_auth_registrations"');
  }
}
