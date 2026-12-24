/** Responsibility: Superadmin Users Directory table and pagination container; delegates domain/state logic to module-owned hooks. */
/** Data-Flow: owning users-directory page -> typed user rows and columns -> feature-local semantic table and pagination. */
import SuperadminUsersDirectorySemanticTable from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectorySemanticTable';
import SuperadminUsersDirectoryPagination from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryPagination';
import type { SuperadminUsersContentProps, SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

/** Renders the live `users_directory` semantic table and server-backed pagination controls. */
export default function SuperadminUsersDirectoryContent({
  users,
  userCols,
  page = 1,
  limit = 10,
  total,
  onPageChange,
  onPageSizeChange,
}: SuperadminUsersContentProps & {
  page?: number;
  limit?: number;
  total?: number;
  onPageChange?: (nextPage: number) => void;
  onPageSizeChange?: (nextLimit: number) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm flex flex-col min-h-[480px]">
      <div className="flex-1 w-full flex flex-col justify-between">
        <SuperadminUsersDirectorySemanticTable<SuperadminUserData>
          rowData={users}
          columnDefs={userCols}
          headerHeight={48}
          rowHeight={56}
          pagination={!(typeof total === 'number' && onPageChange)}
          paginationPageSize={limit}
          hideFilter
          suppressCellFocus={false}
          getRowId={(params) => params.data.id}
        />
        {typeof total === 'number' && onPageChange && (
          <div className="border-t border-border px-4 py-3">
            <SuperadminUsersDirectoryPagination
              page={Math.max(0, page - 1)}
              pageSize={limit}
              totalItems={total}
              onPageChange={(next) => onPageChange(next + 1)}
              onPageSizeChange={(nextLimit) => onPageSizeChange?.(nextLimit)}
              itemLabel="users"
            />
          </div>
        )}
      </div>
    </div>
  );
}
