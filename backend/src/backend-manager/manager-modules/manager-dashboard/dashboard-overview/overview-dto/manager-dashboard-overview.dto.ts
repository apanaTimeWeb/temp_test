// RESPONSIBILITY: Validated query DTO for manager dashboard overview.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class ManagerDashboardOverviewQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID filter within the tenant.' })
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}
