// RESPONSIBILITY: Framework-free domain rules/models for billing-transactions-ledger (read model, BigInt paise math).
// FLOW: SuperadminBillingTransactionsLedgerResponseMapper | ReadRepository -> superadmin-billing-transactions-ledger-read-model.domain.ts

import type {
  SuperadminPaymentTransactionRecord,
  TransactionsLedgerProjection,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

const PAISE_SCALE = 100n;
const FEE_PERCENT = 2n;
const FEE_RUPEE_DIVISOR = 10000n;
const FEE_HALF_ROUND = 5000n;

/**
 * Converts a decimal currency string/number to exact integer paise (BigInt).
 * Non-finite, blank, null, or malformed inputs fail safely to 0n.
 */
export function toMinorPaise(value: unknown): bigint {
  if (typeof value === 'bigint') return value * PAISE_SCALE;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0n;
    return parseDecimalToPaise(value.toFixed(2));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return 0n;
    return parseDecimalToPaise(trimmed);
  }
  return 0n;
}

function parseDecimalToPaise(raw: string): bigint {
  const match = raw.match(/^([+-])?(\d+)(?:\.(\d+))?$/);
  if (!match) return 0n;
  const sign = match[1] === '-' ? -1n : 1n;
  const whole = BigInt(match[2]);
  const fracRaw = match[3] ?? '';
  const fracPadded = (fracRaw + '000').slice(0, 3);
  const firstTwo = BigInt(fracPadded.slice(0, 2));
  const thirdDigit = Number(fracPadded[2]);
  const roundedFrac = thirdDigit >= 5 ? firstTwo + 1n : firstTwo;
  return sign * (whole * PAISE_SCALE + roundedFrac);
}

/**
 * Converts exact integer paise (BigInt) back to a 2-decimal number for DTO serialization.
 */
export function fromMinorPaise(paise: bigint): number {
  const sign = paise < 0n ? '-' : '';
  const abs = paise < 0n ? -paise : paise;
  const whole = abs / PAISE_SCALE;
  const frac = String(abs % PAISE_SCALE).padStart(2, '0');
  return Number(`${sign}${whole}.${frac}`);
}

/**
 * Computes the 2% gateway fee rounded half-up to whole rupees using exact BigInt arithmetic.
 * Returns 0n for zero or negative amounts.
 */
export function computeGatewayFeePaise(amountPaise: bigint): bigint {
  if (amountPaise <= 0n) return 0n;
  const feeRupees = (amountPaise * FEE_PERCENT + FEE_HALF_ROUND) / FEE_RUPEE_DIVISOR;
  return feeRupees * PAISE_SCALE;
}

/**
 * Subtracts fee from gross amount in exact paise, floored at 0n.
 */
export function computeNetAmountPaise(amountPaise: bigint, feePaise: bigint): bigint {
  const net = amountPaise - feePaise;
  return net > 0n ? net : 0n;
}

/**
 * Aggregates transactions ledger KPIs and settled amounts using exact BigInt paise math.
 */
export function computeTransactionsLedgerProjection(
  items: readonly SuperadminPaymentTransactionRecord[],
): TransactionsLedgerProjection {
  let successCount = 0;
  let failedCount = 0;
  let refundedCount = 0;
  let grossPaise = 0n;
  let totalFeesPaise = 0n;
  let netSettledPaise = 0n;

  for (const tx of items) {
    if (tx.status === 'Success') {
      successCount += 1;
      grossPaise += toMinorPaise(tx.amount);
      totalFeesPaise += toMinorPaise(tx.fee);
      netSettledPaise += toMinorPaise(tx.netAmount);
    } else if (tx.status === 'Failed') {
      failedCount += 1;
    } else if (tx.status === 'Refunded') {
      refundedCount += 1;
    }
  }

  return Object.freeze({
    totalTransactions: items.length,
    successCount,
    failedCount,
    refundedCount,
    grossAmount: fromMinorPaise(grossPaise),
    totalFees: fromMinorPaise(totalFeesPaise),
    netSettledAmount: fromMinorPaise(netSettledPaise),
    items,
  });
}
