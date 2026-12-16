// RESPONSIBILITY: Validated DTO for system-health-overview operational actions (ping, cron, pool optimize, restart, killswitch, rollback).
// FLOW: SuperadminSystemHealthOverviewController -> SuperadminSystemHealthOverviewService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export type SystemHealthActionType =
  | 'optimize_compute'
  | 'optimize_db'
  | 'ping_integration'
  | 'run_cron'
  | 'restart_service'
  | 'toggle_flag'
  | 'rollback_release';

export class SuperadminSystemHealthOverviewActionRequestDto {
  @ApiProperty({
    enum: ['optimize_compute', 'optimize_db', 'ping_integration', 'run_cron', 'restart_service', 'toggle_flag', 'rollback_release'],
  })
  @IsIn(['optimize_compute', 'optimize_db', 'ping_integration', 'run_cron', 'restart_service', 'toggle_flag', 'rollback_release'])
  actionType!: SystemHealthActionType;

  @ApiProperty({ description: 'Target resource or identifier for the operation.' })
  @IsString()
  @MaxLength(120)
  targetId!: string;

  @ApiPropertyOptional({ description: 'Optional boolean state when toggling a runtime flag.' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
