// RESPONSIBILITY: Request DTOs for member directory CRUD (Rule 37, Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsDateString, IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

export class AdminMembersDirectoryListQueryDto extends PaginationQueryDto {}

