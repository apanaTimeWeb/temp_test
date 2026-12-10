// RESPONSIBILITY: Request DTOs for member directory CRUD (Rule 37, Rule 116).
// FLOW: controllers/services -> AdminMembersDirectoryListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminMembersDirectoryListQueryDto extends PaginationQueryDto {}
