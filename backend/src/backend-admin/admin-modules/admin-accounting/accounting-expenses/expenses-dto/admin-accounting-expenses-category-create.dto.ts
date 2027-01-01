// RESPONSIBILITY: Validated DTO for creating a tenant-scoped custom expense category (S16 #2b).
// FLOW: POST /api/v1/admin/accounting/expenses/categories -> ValidationPipe -> AdminAccountingExpensesService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsISO4217CurrencyCode, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

const trimValue = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class AdminAccountingExpenseCategoryCreateDto {
  @ApiProperty({ example: 'Generator Diesel', minLength: 2, maxLength: 80 })
  @Transform(trimValue)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare name: string;

  @ApiPropertyOptional({ example: '#6366f1', default: '#6366f1' })
  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color must be a 6-digit hex code' })
  declare color?: string;

  @ApiPropertyOptional({ example: 500000, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare budgetMinor?: number;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  declare currency?: string;
}
