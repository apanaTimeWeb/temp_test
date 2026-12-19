// RESPONSIBILITY: API client for manager accounts_expenses with Zod validation and normalized failures.
import { MANAGER_ACCOUNTS_EXPENSES_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/config/manager_accounts_expenses.url_config';
import {
  MANAGER_EXPENSES_ERROR_CODES,
  MANAGER_EXPENSES_HTTP_STATUS,
  MANAGER_EXPENSES_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import {
  ManagerExpenseDeleteResultSchema,
  ManagerExpenseItemSchema,
  ManagerExpensesBranchInfoSchema,
  ManagerExpensesExportCsvSchema,
  ManagerExpensesListSchema,
  type ManagerExpenseDeleteResult,
  type ManagerExpensesBranchInfo,
  type ManagerExpensesExportCsvResult,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesApiSchema';
import type {
  CreateManagerExpensePayload,
  Expense,
  ManagerExpensesListQueryParams,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import {
  ApiResponseError,
  apiFetch,
  type ApiFailure,
  type ApiResponse,
} from '@/lib/api';

function buildFailure<T>(
  errorCode: string,
  statusCode: number,
  requestId: string,
  message = '',
): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message,
    errorCode,
    statusCode,
    requestId,
  };
  return failure;
}

function normalizeThrownError<T>(error: unknown): ApiResponse<T> {
  if (error instanceof ApiResponseError) {
    return buildFailure<T>(
      error.errorCode ?? MANAGER_EXPENSES_ERROR_CODES.REQUEST_FAILED,
      error.statusCode ?? 0,
      error.requestId ?? '',
      '',
    );
  }
  const isAbort = error instanceof Error && error.name === 'AbortError';
  return buildFailure<T>(
    isAbort ? MANAGER_EXPENSES_ERROR_CODES.TIMEOUT : MANAGER_EXPENSES_ERROR_CODES.NETWORK_ERROR,
    0,
    '',
  );
}

function buildExpensesQueryString(params?: ManagerExpensesListQueryParams): string {
  const search = new URLSearchParams();
  const limit = Math.min(
    MANAGER_EXPENSES_LIMITS.MAX_QUERY_LIMIT,
    Math.max(1, params?.limit ?? MANAGER_EXPENSES_LIMITS.DEFAULT_QUERY_LIMIT),
  );
  search.set('limit', String(limit));
  if (params?.page && params.page > 0) search.set('page', String(params.page));
  if (params?.branchId) search.set('branchId', params.branchId);
  if (params?.status) search.set('status', params.status);
  return search.toString();
}

export async function fetchManagerExpensesBranchInfo(): Promise<ApiResponse<ManagerExpensesBranchInfo>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.BRANCH_INFO, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerExpensesBranchInfoSchema.safeParse(res.data);
    if (!parsed.success) {
      return buildFailure<ManagerExpensesBranchInfo>(
        MANAGER_EXPENSES_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_EXPENSES_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerExpensesBranchInfo>(error);
  }
}

export async function fetchManagerExpenses(
  params?: ManagerExpensesListQueryParams,
): Promise<ApiResponse<Expense[]>> {
  try {
    const query = buildExpensesQueryString(params);
    const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_EXPENSES_API.LIST}?${query}`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerExpensesListSchema.safeParse(res.data);
    if (!parsed.success) {
      return buildFailure<Expense[]>(
        MANAGER_EXPENSES_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_EXPENSES_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<Expense[]>(error);
  }
}

export async function createManagerExpense(
  body: CreateManagerExpensePayload,
  idempotencyKey: string,
): Promise<ApiResponse<Expense>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.CREATE, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) return res;
    const parsed = ManagerExpenseItemSchema.safeParse(res.data);
    if (!parsed.success) {
      return buildFailure<Expense>(
        MANAGER_EXPENSES_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_EXPENSES_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<Expense>(error);
  }
}

export async function deleteManagerExpense(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerExpenseDeleteResult>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.DELETE(id), {
      method: 'DELETE',
      idempotencyKey,
    });
    if (!res.success) return res;
    const parsed = ManagerExpenseDeleteResultSchema.safeParse(res.data ?? { deleted: true });
    if (!parsed.success) {
      return buildFailure<ManagerExpenseDeleteResult>(
        MANAGER_EXPENSES_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_EXPENSES_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerExpenseDeleteResult>(error);
  }
}

export async function exportManagerExpensesReport(
  params?: ManagerExpensesListQueryParams,
): Promise<ApiResponse<ManagerExpensesExportCsvResult>> {
  try {
    const query = buildExpensesQueryString(params);
    const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_EXPENSES_API.EXPORT_CSV}?${query}`, {
      method: 'GET',
    });
    if (!res.success) return res;
    const parsed = ManagerExpensesExportCsvSchema.safeParse(res.data);
    if (!parsed.success) {
      return buildFailure<ManagerExpensesExportCsvResult>(
        MANAGER_EXPENSES_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_EXPENSES_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerExpensesExportCsvResult>(error);
  }
}
