// RESPONSIBILITY: Service orchestrating branch operational settings reads & upserts.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import {
  AdminSettingsBranchUpsertRequestDto,
  type AdminSettingsBranchResponseDto,
} from '../branches-dto/admin-settings-branches.dto.ts';
import {
  AdminSettingsBranchesDatabaseUnavailableException,
  AdminSettingsBranchesNotFoundException,
  AdminSettingsBranchesTransactionFailedException,
  AdminSettingsBranchesValidationException,
} from '../branches-exceptions/admin-settings-branches.exceptions.ts';
import { AdminSettingsBranchesMapper } from '../branches-mappers/admin-settings-branches.mapper.ts';
import { AdminSettingsBranchesReadRepository } from '../branches-repositories/admin-settings-branches-read.repository.ts';
import { AdminSettingsBranchesWriteRepository } from '../branches-repositories/admin-settings-branches-write.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AdminSettingsBranchesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsBranchesReadRepository,
    private readonly writeRepository: AdminSettingsBranchesWriteRepository,
    private readonly mapper: AdminSettingsBranchesMapper,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new AdminSettingsBranchesValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminSettingsBranchesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listBranches(gymId?: string): Promise<ApiSuccess<AdminSettingsBranchResponseDto[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();
    try {
      const items = await this.readRepository.listByGymId(ds.manager, validGymId);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_BRANCHES_LISTED',
        data: items.map((i) => this.mapper.toResponseDto(i)),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsBranchesTransactionFailedException();
    }
  }

  async upsertBranch(
    gymId: string | undefined,
    branchId: string,
    rawInput: unknown,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = this.assertUuid(branchId, 'branchId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSettingsBranchesValidationException('Invalid branch settings payload');
    }

    const dto = plainToInstance(AdminSettingsBranchUpsertRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSettingsBranchesValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const exists = await this.readRepository.branchExists(manager, validGymId, validBranchId);
        if (!exists) {
          throw new AdminSettingsBranchesNotFoundException();
        }
        const saved = await this.writeRepository.upsertBranchSetting(manager, {
          gymId: validGymId,
          branchId: validBranchId,
          workingHours: (dto.workingHours ?? '06:00 AM - 11:00 PM').trim(),
          weeklyHoliday: (dto.weeklyHoliday ?? 'None').trim(),
          qrCheckInEnabled: dto.qrCheckInEnabled ?? true,
          seatAutoReleaseDays: dto.seatAutoReleaseDays ?? 7,
        });
        return {
          success: true,
          message: 'ADMIN.SETTINGS_BRANCHES_UPDATED',
          data: this.mapper.toResponseDto(saved),
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsBranchesTransactionFailedException();
    }
  }
}
