// RESPONSIBILITY: Optional currency DTO for idempotently seeding starter expense categories.
// FLOW: POST /api/v1/admin/accounting/expenses/categories/seed-defaults -> ValidationPipe -> AdminAccountingExpensesService

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches } from 'class-validator';

export class AdminAccountingExpenseCategorySeedDto {
  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(/^[A-Z]{3}$/, { message: 'currency must be a 3-letter ISO-4217 code' })
  declare currency?: string;
}
