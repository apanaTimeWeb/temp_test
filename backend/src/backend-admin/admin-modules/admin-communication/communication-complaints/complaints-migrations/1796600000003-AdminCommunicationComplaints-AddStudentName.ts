import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationComplaintsAddStudentName1796600000003 implements MigrationInterface {
  name = 'AdminCommunicationComplaintsAddStudentName1796600000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_complaints
        ADD COLUMN IF NOT EXISTS student_name varchar(120) NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_complaints
        DROP COLUMN IF EXISTS student_name;
    `);
  }
}
