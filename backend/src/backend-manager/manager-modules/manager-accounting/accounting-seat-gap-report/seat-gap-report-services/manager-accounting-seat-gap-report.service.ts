// RESPONSIBILITY: Service orchestrating manager seat gap report and CSV export.
// FLOW: ManagerAccountingSeatGapReportQueryController -> ManagerAccountingSeatGapReportService -> DataSource | ManagerAccountingSeatGapReportRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAccountingSeatGapDatabaseUnavailableException,
  ManagerAccountingSeatGapTransactionFailedException,
  ManagerAccountingSeatGapValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';
import { ManagerAccountingSeatGapReportRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-accounting-seat-gap-report.service implementation.
 */
@Injectable()
export class ManagerAccountingSeatGapReportService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAccountingSeatGapReportRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAccountingSeatGapValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAccountingSeatGapDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getReport(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ApiSuccess<ManagerSeatGapReportRowDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.getSeatGapReport(ds.manager, validLibraryId, validBranchId, pagination);
      return {
        success: true,
        message: 'MANAGER.SEAT_GAP_REPORT_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingSeatGapTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const rows = await this.repository.getSeatGapReport(ds.manager, validLibraryId, validBranchId);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Shift', 'Timing', 'Capacity', 'Occupied', 'Vacant', 'Occupancy %', 'Actual Revenue', 'Potential Revenue', 'Revenue Gap'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.shiftName),
          escape(r.timing),
          String(r.totalCapacity),
          String(r.occupiedSeats),
          String(r.vacantSeats),
          `${r.occupancyPct}%`,
          String(r.actualRevenueMinor),
          String(r.potentialRevenueMinor),
          String(r.revenueGapMinor),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.SEAT_GAP_REPORT_EXPORTED',
        data: {
          filename: `manager-seat-gap-report-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingSeatGapTransactionFailedException();
    }
  }

  async listMatchingLeads(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ApiSuccess<Array<{
    id: string;
    name: string;
    phone: string;
    preferredShift: string;
    status: string;
    enquiryDate: string | null;
    createdAt: string;
  }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listMatchingLeads(ds.manager, validLibraryId, validBranchId, pagination);
      return {
        success: true,
        message: 'MANAGER.SEAT_GAP_MATCHING_LEADS_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingSeatGapTransactionFailedException();
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    id: string,
    status: 'vacant' | 'maintenance',
  ): Promise<ApiSuccess<{ id: string; status: 'vacant' | 'maintenance' }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateStatus(em, validLibraryId, validId, status));
      return {
        success: true,
        message: 'MANAGER.SEAT_GAP_STATUS_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingSeatGapTransactionFailedException();
    }
  }
}
