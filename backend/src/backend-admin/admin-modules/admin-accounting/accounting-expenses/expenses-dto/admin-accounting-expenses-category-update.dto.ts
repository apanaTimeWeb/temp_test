// RESPONSIBILITY: Validated DTO for updating a tenant-scoped custom expense category.
// FLOW: PATCH /api/v1/admin/accounting/expenses/categories/:id -> ValidationPipe -> AdminAccountingExpensesService

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

const trimValue = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class AdminAccountingExpenseCategoryUpdateDto {
  @ApiPropertyOptional({ example: 'Generator Diesel', minLength: 2, maxLength: 80 })
  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare name?: string;

  @ApiPropertyOptional({ example: '#10b981' })
  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color must be a 6-digit hex code' })
  declare color?: string;

  @ApiPropertyOptional({ example: 500000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare budgetMinor?: number;
}
