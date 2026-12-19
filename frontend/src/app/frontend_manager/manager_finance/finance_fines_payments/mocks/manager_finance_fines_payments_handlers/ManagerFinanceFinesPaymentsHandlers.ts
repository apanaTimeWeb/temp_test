import { MANAGER_FINANCE_FINES_PAYMENTS_API } from '@/app/frontend_manager/manager_finance/finance_fines_payments/config/manager_finance_fines_payments.url_config';
import { http, HttpResponse } from 'msw';

const REQ_ID = 'msw-finance-fines-payments';
const SAMPLE_FINE = {
  id: '11111111-1111-4111-8111-111111111111',
  memberName: 'Aarav Sharma',
  smartId: 'LIB-101',
  fineType: 'Overdue Book',
  amountMinor: 15000,
  status: 'PENDING',
  issuedDate: '2026-12-01',
};

export const managerFinanceFinesPaymentsHandlers = [
  http.get(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.LIST}`, () =>
    HttpResponse.json({ success: true, message: 'OK', requestId: REQ_ID, data: [SAMPLE_FINE] }),
  ),
  http.get(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.EXPORT_CSV}`, () =>
    HttpResponse.json({ success: true, message: 'OK', requestId: REQ_ID, data: { filename: 'fines.csv', csv: 'id,amount\n1,15000', count: 1 } }),
  ),
  http.patch('*/api/v1/manager/finance/fines-payments/:id/waive', ({ request, params }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return HttpResponse.json({ success: false, message: 'Missing key', data: null, errorCode: 'MISSING_IDEMPOTENCY_KEY', statusCode: 400, requestId: REQ_ID }, { status: 400 });
    }
    return HttpResponse.json({ success: true, message: 'Waived', requestId: REQ_ID, data: { ...SAMPLE_FINE, id: String(params.id), status: 'WAIVED' } });
  }),
  http.post('*/api/v1/manager/finance/fines-payments/:id/collect', ({ request, params }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return HttpResponse.json({ success: false, message: 'Missing key', data: null, errorCode: 'MISSING_IDEMPOTENCY_KEY', statusCode: 400, requestId: REQ_ID }, { status: 400 });
    }
    return HttpResponse.json({ success: true, message: 'Collected', requestId: REQ_ID, data: { ...SAMPLE_FINE, id: String(params.id), status: 'PAID' } });
  }),
];
