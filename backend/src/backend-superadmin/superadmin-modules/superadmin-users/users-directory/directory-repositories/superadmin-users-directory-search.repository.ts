// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

/**
 * superadmin-users-directory-search.repository implementation.
 */
@Injectable()
export class SuperadminUsersDirectorySearchRepository {
  private readonly records = new Map<string, SuperadminDirectoryUserRecord>();

  seed(items: readonly SuperadminDirectoryUserRecord[]): void {
    this.records.clear();
    for (const item of items) {
      this.records.set(item.id, item);
    }
  }

  save(record: SuperadminDirectoryUserRecord): void {
    this.records.set(record.id, record);
  }

  all(): readonly SuperadminDirectoryUserRecord[] {
    return Array.from(this.records.values());
  }

  findById(id: string): SuperadminDirectoryUserRecord | null {
    return this.records.get(id) ?? null;
  }

  findByUsernameOrEmail(username: string, email: string): SuperadminDirectoryUserRecord | null {
    for (const u of this.records.values()) {
      if (u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === email.toLowerCase()) {
        return u;
      }
    }
    return null;
  }

  list(filters: {
    search?: string;
    role?: string;
    status?: string;
    page: number;
    limit: number;
  }): {
    items: readonly SuperadminDirectoryUserRecord[];
    total: number;
    page: number;
    limit: number;
  } {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const role = filters.role?.trim() ?? '';
    const status = filters.status?.trim() ?? '';

    const filtered = Array.from(this.records.values()).filter((u) => {
      if (search) {
        const hay = `${u.name} ${u.username} ${u.email} ${u.branch}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (role && role !== 'ALL' && u.role !== role) return false;
      if (status && status !== 'ALL' && u.status !== status) return false;
      return true;
    });

    const start = (filters.page - 1) * filters.limit;
    return {
      items: filtered.slice(start, start + filters.limit),
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }
}
