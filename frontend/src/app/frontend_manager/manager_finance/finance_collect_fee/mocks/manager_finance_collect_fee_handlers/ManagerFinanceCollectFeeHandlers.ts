import { MANAGER_FINANCE_COLLECT_FEE_API } from '@/app/frontend_manager/manager_finance/finance_collect_fee/config/manager_finance_collect_fee.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

const REQ_ID = 'msw-finance-collect-fee';
const SAMPLE_STUDENT_ID = '11111111-1111-4111-8111-111111111111';

export const managerFinanceCollectFeeHandlers = [
  http.get('*/api/v1/manager/finance/collect-fee/lookup', () =>
    HttpResponse.json({
      success: true,
      message: 'OK',
      requestId: REQ_ID,
      data: [
        {
          id: SAMPLE_STUDENT_ID,
          name: 'Aarav Sharma',
          smartId: 'LIB-101',
          phone: '9876500001',
          status: 'ACTIVE',
          dueFeeMinor: 120000,
          planName: 'Monthly Seat Plan',
          shiftName: 'Morning',
          seatNumber: 'A-01',
          expiryDate: '2026-12-31',
        },
      ],
    }),
  ),
  http.get('*/api/v1/manager/finance/collect-fee/student/:studentId/plan', ({ params }) =>
    HttpResponse.json({
      success: true,
      message: 'OK',
      requestId: REQ_ID,
      data: {
        studentId: String(params.studentId),
        planName: 'Monthly Seat Plan',
        planPriceMinor: 120000,
        dueFeeMinor: 120000,
        expiryDate: '2026-12-31',
      },
    }),
  ),
  http.get(`*${MANAGER_FINANCE_COLLECT_FEE_API.PAYMENT_MODES}`, () =>
    HttpResponse.json({ success: true, message: 'OK', requestId: REQ_ID, data: ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] }),
  ),
  http.get('*/api/v1/manager/finance/collect-fee/coupons/validate', ({ request }) => {
    const code = new URL(request.url).searchParams.get('code') ?? 'SAVE10';
    return HttpResponse.json({
      success: true,
      message: 'OK',
      requestId: REQ_ID,
      data: { couponId: '22222222-2222-4222-8222-222222222222', code, discountType: 'FLAT', discountValue: 100, discountMinor: 10000 },
    });
  }),
  http.post(`*${MANAGER_FINANCE_COLLECT_FEE_API.COLLECT}`, ({ request }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return HttpResponse.json(
        { success: false, message: 'Missing key', data: null, error: 'MISSING_IDEMPOTENCY_KEY', errorCode: 'MISSING_IDEMPOTENCY_KEY', statusCode: StatusCodes.BAD_REQUEST, requestId: REQ_ID },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    return HttpResponse.json(
      {
        success: true,
        message: 'Created',
        requestId: REQ_ID,
        data: { paymentId: '33333333-3333-4333-8333-333333333333', receiptNumber: 'REC-100001', remainingDueMinor: 0, feeStatus: 'PAID', paymentDate: '2026-12-19' },
      },
      { status: StatusCodes.CREATED },
    );
  }),
];
