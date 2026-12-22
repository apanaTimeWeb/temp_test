import { ADMIN_LOCKERS_MATRIX_API } from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import { http, HttpResponse } from 'msw';

/** Returns the source-supported empty list for the lockers matrix contract; no synthetic live entities are invented. */
export const ADMIN_LOCKERS_MATRIX_MSW_HANDLERS = [
  http.get(`*${ADMIN_LOCKERS_MATRIX_API.LIST}`, () =>
    HttpResponse.json({
      success: true,
      message: 'Synthetic empty lockers fixture loaded.',
      data: [],
      requestId: 'mock-lockers-matrix-lockers',
    }),
  ),
];
