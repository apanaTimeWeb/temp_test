// RESPONSIBILITY: Pure mapping for users-directory (rag); no I/O, no framework state (Rule 89).
// FLOW: SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryRagMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminUsersDirectoryUserDirectoryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-directory-response.dto.js';

export interface SuperadminUsersDirectoryRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-users-directory';
  readonly document: string;
  readonly metadata: {
    readonly total: number;
    readonly activeCount: number;
    readonly twoFactorEnabledCount: number;
    readonly generatedAt: string;
  };
}

@Injectable()
export class SuperadminUsersDirectoryRagMapper {
  toRagDocument(
    dir: SuperadminUsersDirectoryUserDirectoryResponseDto,
  ): SuperadminUsersDirectoryRagDocument {
    const lines: string[] = [
      '# Superadmin Users Directory',
      `- Total: ${dir.summary.totalUsers} | Active: ${dir.summary.activeCount} | Locked: ${dir.summary.lockedCount} | 2FA Enabled: ${dir.summary.twoFactorEnabledCount}`,
      '',
      '## Users',
    ];
    for (const u of dir.items) {
      lines.push(
        `- [${u.username}] ${u.name} (${u.role}) | Branch: ${u.branch} | 2FA: ${u.twoFactor} | Status: ${u.status}`,
      );
    }
    return {
      format: 'rag',
      module: 'superadmin-users-directory',
      document: lines.join('\n'),
      metadata: {
        total: dir.total,
        activeCount: dir.summary.activeCount,
        twoFactorEnabledCount: dir.summary.twoFactorEnabledCount,
        generatedAt: dir.generatedAt,
      },
    };
  }
}
