import { MANAGER_FINANCE_FINES_PAYMENTS_API } from '@/app/frontend_manager/manager_finance/finance_fines_payments/config/manager_finance_fines_payments.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

const REQ_ID = 'msw-finance-fines-payments';
const SAMPLE_MEMBER = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Aarav Sharma',
  smartId: 'LIB-101',
  status: 'ACTIVE',
};
const SAMPLE_FINE = {
  id: '11111111-1111-4111-8111-111111111111',
  studentName: 'Aarav Sharma',
  smartId: 'LIB-101',
  fineType: 'Overdue Book',
  amountMinor: 15000,
  waivedMinor: 0,
  paidMinor: 0,
  status: 'PENDING',
  dueDate: '2026-12-01',
  addToRenewal: false,
};
const SAMPLE_LEDGER_ITEM = {
  id: '33333333-3333-4333-8333-333333333333',
  receiptNumber: 'RCP-FINE-20261201-ABC123',
  txnId: 'TXN-101',
  memberName: 'Aarav Sharma',
  smartId: 'LIB-101',
  phone: '9876543210',
  email: 'aarav@example.com',
  amountMinor: 0,
  lateFeeMinor: 15000,
  currency: 'INR',
  mode: 'CASH',
  status: 'PAID',
  paymentDate: '2026-12-01',
  receivedBy: 'Manager',
  remark: 'Sample receipt',
};
const SAMPLE_KPIS = {
  todaysCollectionMinor: 15000,
  totalPendingFinesMinor: 15000,
  overdueFinesMinor: 0,
  lostKeyChargesMinor: 0,
  damageChargesMinor: 0,
  pendingCount: 1,
  partiallyPaidCount: 0,
  paidCount: 1,
  receiptsCount: 1,
  paymentModeTotals: {
    upiMinor: 0,
    cashMinor: 15000,
    cardBankMinor: 0,
    totalMinor: 15000,
    receiptCount: 1,
  },
};

function missingIdempotencyKey() {
  return HttpResponse.json(
    {
      success: false,
      message: 'Missing key',
      data: null,
      error: 'MISSING_IDEMPOTENCY_KEY',
      errorCode: 'MISSING_IDEMPOTENCY_KEY',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: REQ_ID,
    },
    { status: StatusCodes.BAD_REQUEST },
  );
}

export const managerFinanceFinesPaymentsHandlers = [
  http.get(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.KPIS}`, () =>
    HttpResponse.json({ success: true, message: 'OK', requestId: REQ_ID, data: SAMPLE_KPIS }),
  ),
  http.get(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.PAYMENTS_LEDGER}`, () =>
    HttpResponse.json({
      success: true,
      message: 'OK',
      requestId: REQ_ID,
      data: [SAMPLE_LEDGER_ITEM],
      meta: { total: 1, page: 1, limit: 50 },
    }),
  ),
  http.get(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.MEMBERS}`, () =>
    HttpResponse.json({ success: true, message: 'OK', requestId: REQ_ID, data: [SAMPLE_MEMBER] }),
  ),
  http.get(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.EXPORT_CSV}`, () =>
    HttpResponse.json({ success: true, message: 'OK', requestId: REQ_ID, data: { filename: 'fines.csv', csv: 'id,amount\n1,15000', count: 1 } }),
  ),
  http.get(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.LIST}`, () =>
    HttpResponse.json({ success: true, message: 'OK', requestId: REQ_ID, data: [SAMPLE_FINE] }),
  ),
  http.post(`*${MANAGER_FINANCE_FINES_PAYMENTS_API.CREATE}`, ({ request }) => {
    if (!request.headers.get('Idempotency-Key')) return missingIdempotencyKey();
    return HttpResponse.json(
      { success: true, message: 'Created', requestId: REQ_ID, data: SAMPLE_FINE },
      { status: StatusCodes.CREATED },
    );
  }),
  http.patch('*/api/v1/manager/finance/fines-payments/:id/renewal-flag', ({ request, params }) => {
    if (!request.headers.get('Idempotency-Key')) return missingIdempotencyKey();
    return HttpResponse.json({
      success: true,
      message: 'Updated',
      requestId: REQ_ID,
      data: { ...SAMPLE_FINE, id: String(params.id), addToRenewal: true },
    });
  }),
  http.patch('*/api/v1/manager/finance/fines-payments/:id/waive', ({ request, params }) => {
    if (!request.headers.get('Idempotency-Key')) return missingIdempotencyKey();
    return HttpResponse.json({
      success: true,
      message: 'Waived',
      requestId: REQ_ID,
      data: { ...SAMPLE_FINE, id: String(params.id), status: 'WAIVED' },
    });
  }),
  http.post('*/api/v1/manager/finance/fines-payments/:id/collect', ({ request, params }) => {
    if (!request.headers.get('Idempotency-Key')) return missingIdempotencyKey();
    return HttpResponse.json({
      success: true,
      message: 'Collected',
      requestId: REQ_ID,
      data: { ...SAMPLE_FINE, id: String(params.id), status: 'PAID' },
    });
  }),
];
