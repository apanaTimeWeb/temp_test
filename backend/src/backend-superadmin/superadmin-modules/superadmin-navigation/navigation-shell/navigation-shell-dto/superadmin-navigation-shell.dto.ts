// RESPONSIBILITY: DTOs and Zod validation contracts for superadmin-navigation/navigation-shell.
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const UpdateNavigationShellPreferencesSchema = z
  .object({
    density: z.enum(['compact', 'comfortable']),
  })
  .strict();

export const ListNavigationShellAlertsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type NavigationShellDensity = 'compact' | 'comfortable';
export type NavigationShellAlertTone = 'success' | 'danger' | 'primary' | 'warning';

export interface NavigationShellAlertRecord {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly time: string;
  readonly tone: NavigationShellAlertTone;
  readonly unread: boolean;
  readonly link?: string;
}

export interface NavigationShellContextData {
  readonly actorId: string;
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly status: string;
  readonly density: NavigationShellDensity;
  readonly unreadAlertsCount: number;
  readonly alerts: ReadonlyArray<NavigationShellAlertRecord>;
}

export interface NavigationShellPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export class UpdateNavigationShellPreferencesDto {
  @ApiProperty({ enum: ['compact', 'comfortable'] })
  declare density: NavigationShellDensity;
}
