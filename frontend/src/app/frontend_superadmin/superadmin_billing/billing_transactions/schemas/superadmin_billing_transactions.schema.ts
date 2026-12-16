import { z } from 'zod';

export const billingTransactionRecordSchema = z.object({
  id: z.string(),
  invoiceId: z.string(),
  tenant: z.string(),
  date: z.string(),
  amount: z.coerce.number(),
  fee: z.coerce.number(),
  netAmount: z.coerce.number(),
  method: z.string(),
  gateway: z.string(),
  utr: z.string(),
  status: z.string(),
  failureReason: z.string().optional(),
});

export const billingTransactionsLedgerResponseSchema = z.object({
  items: z.array(billingTransactionRecordSchema).optional(),
  projection: z
    .object({
      items: z.array(billingTransactionRecordSchema).optional(),
    })
    .passthrough()
    .optional(),
});
