// RESPONSIBILITY: Optional currency DTO for idempotently seeding starter expense categories.
// FLOW: POST /api/v1/admin/accounting/expenses/categories/seed-defaults -> ValidationPipe -> AdminAccountingExpensesService

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsISO4217CurrencyCode, IsOptional, IsString } from 'class-validator';

export class AdminAccountingExpenseCategorySeedDto {
  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  declare currency?: string;
}
