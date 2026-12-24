// RESPONSIBILITY: Zod validation schemas for Superadmin Platform Billing & Invoices module aligned to backend DTOs.
import { z } from 'zod';

const INVOICE_NUMBER_REGEX = /^INV-\d{4,6}-(?:\d{4,6}|[A-Z0-9]{6,10})$/;

export const SUPERADMIN_CREATE_INVOICE_SCHEMA = z.object({
  invoiceId: z.string().trim().regex(INVOICE_NUMBER_REGEX, 'Invoice format must be INV-YYYY-XXXX'),
  tenant: z.string().trim().min(2, 'Tenant name is required').max(100),
  legalName: z.string().trim().max(120).optional(),
  billingAddress: z.string().trim().max(200).optional(),
  cityStatePin: z.string().trim().max(100).optional(),
  gst: z.string().trim().length(15, 'GSTIN must be exactly 15 characters').optional(),
  subtotal: z.number().positive('Subtotal must be greater than zero'),
  discount: z.number().nonnegative().default(0),
  promoCode: z.string().trim().toUpperCase().min(2).max(40).optional(),
  taxType: z.enum(['intra', 'inter']),
  method: z.string().min(1, 'Payment method required'),
  status: z.enum(['Paid', 'Pending', 'Overdue', 'Failed', 'Partially Paid', 'Refunded']),
  billingCycle: z.enum(['Monthly', 'Half-Yearly', 'Annual']),
  email: z.string().email().max(254).optional(),
  phone: z.string().optional(),
});

export const SUPERADMIN_CREATE_INVOICE_FORM_SCHEMA = z.object({
  invoiceId: z.string().trim().regex(INVOICE_NUMBER_REGEX, 'Invoice Number must follow format INV-YYYY-XXXX.'),
  tenant: z.string().trim().min(2, 'Tenant name must be at least 2 characters.').max(100),
  legalName: z.string().trim().max(120),
  billingAddress: z.string().trim().max(200),
  cityStatePin: z.string().trim().max(100),
  gst: z.string().trim().refine((v) => v === '' || v.length === 15, 'GSTIN must be exactly 15 characters when provided.'),
  subtotal: z.number({ invalid_type_error: 'Subtotal must be greater than 0.' }).positive('Subtotal must be greater than 0.'),
  discount: z.number({ invalid_type_error: 'Discount must be 0 or greater.' }).min(0, 'Discount must be 0 or greater.'),
  promoCode: z.string().trim().max(40),
  taxType: z.enum(['intra', 'inter']),
  method: z.string().trim().min(1, 'Payment method is required.'),
  status: z.enum(['Pending', 'Overdue']),
  billingCycle: z.enum(['Monthly', 'Half-Yearly', 'Annual']),
  email: z.string().trim().max(254).refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Billing Contact Email must be a valid email address.'),
  phone: z.string().trim().max(30),
});

export const SUPERADMIN_MARK_PAID_SCHEMA = z.object({
  paidAmount: z.number({ invalid_type_error: 'Enter a valid payment amount.' }).positive('Payment amount must be greater than 0.'),
  method: z.enum(['UPI', 'Card', 'NetBanking', 'Bank Transfer']),
  paymentReference: z.string().trim().min(3, 'UTR / payment reference must be at least 3 characters.').max(120),
  offlinePaymentConfirmed: z.boolean().refine((v) => v === true, 'Confirm offline payment receipt before marking paid.'),
});

export const SUPERADMIN_AUTO_GENERATE_SCHEMA = z.object({
  billingMonth: z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Select a valid billing month (YYYY-MM).'),
});

export const SUPERADMIN_CREDIT_NOTE_SCHEMA = z.object({
  amount: z.number({ invalid_type_error: 'Enter a valid credit amount.' }).min(1, 'Credit amount must be at least 1.'),
  reason: z.enum(['Cancellation', 'Billing Error', 'Goodwill Refund', 'Plan Downgrade']),
  notes: z.string().trim().max(460),
});

export const SUPERADMIN_FAILURE_POLICY_SCHEMA = z.object({
  graceDays: z.number().int().min(3, 'Grace Buffer must be 3-30 days.').max(30, 'Grace Buffer must be 3-30 days.'),
  maxRetries: z.number().int().min(1, 'Max Retries must be 1-5.').max(5, 'Max Retries must be 1-5.'),
});

export type SuperadminCreateInvoiceValues = z.infer<typeof SUPERADMIN_CREATE_INVOICE_SCHEMA>;
export type SuperadminCreateInvoiceFormValues = z.infer<typeof SUPERADMIN_CREATE_INVOICE_FORM_SCHEMA>;
export type SuperadminMarkPaidFormValues = z.infer<typeof SUPERADMIN_MARK_PAID_SCHEMA>;
export type SuperadminAutoGenerateFormValues = z.infer<typeof SUPERADMIN_AUTO_GENERATE_SCHEMA>;
export type SuperadminCreditNoteFormValues = z.infer<typeof SUPERADMIN_CREDIT_NOTE_SCHEMA>;
export type SuperadminFailurePolicyFormValues = z.infer<typeof SUPERADMIN_FAILURE_POLICY_SCHEMA>;
