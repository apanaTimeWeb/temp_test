// RESPONSIBILITY: Service orchestrating manager alumni directory and member exit archival.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { ManagerMembersAlumniDomain } from '../alumni-domain/manager-members-alumni.domain.ts';
import type { CreateManagerAlumniRecordDto } from '../alumni-dto/manager-members-alumni.dto.ts';
import {
  ManagerMembersAlumniDatabaseUnavailableException,
  ManagerMembersAlumniTransactionFailedException,
  ManagerMembersAlumniValidationException,
} from '../alumni-exceptions/manager-members-alumni.exceptions.ts';
import { ManagerMembersAlumniRepository } from '../alumni-repositories/manager-members-alumni.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ManagerMembersAlumniService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersAlumniRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerMembersAlumniValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerMembersAlumniDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listAlumni(gymId?: string, branchId?: string): Promise<ApiSuccess<ManagerMembersAlumniDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listAlumni(ds.manager, validGymId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.ALUMNI_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersAlumniTransactionFailedException();
    }
  }

  async createAlumniRecord(
    gymId: string | undefined,
    dto: CreateManagerAlumniRecordDto,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.archiveMemberAsAlumni(em, validGymId, dto));
      return {
        success: true,
        message: 'MANAGER.ALUMNI_RECORDED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersAlumniTransactionFailedException();
    }
  }
}
