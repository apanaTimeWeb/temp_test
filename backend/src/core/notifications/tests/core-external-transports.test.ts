// RESPONSIBILITY: Unit tests for env-gated WhatsApp Cloud, SMS/Push webhook adapters, readiness probe, and HMAC-SHA256 verifier.
// FLOW: tsx --test -> core-external-transports.test.ts

import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';

import {
  getExternalTransportReadiness,
  sendEmailViaWebhook,
  sendPushViaWebhook,
  sendSmsViaWebhook,
} from '@/core/notifications/adapters/core-webhook-sms-push.adapter.js';
import {
  isWhatsappCloudConfigured,
  sendWhatsappCloudMessage,
  type TransportFetchFn,
} from '@/core/notifications/adapters/core-whatsapp-cloud.adapter.js';
import { verifyWhatsappWebhookSignature } from '@/core/notifications/adapters/core-whatsapp-webhook-signature.helper.js';

function signPayload(rawBody: string | Buffer, secret: string): string {
  return `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
}

test('isWhatsappCloudConfigured & getExternalTransportReadiness reflect env strictly', () => {
  assert.equal(isWhatsappCloudConfigured({}), false);
  assert.equal(isWhatsappCloudConfigured({ WHATSAPP_ACCESS_TOKEN: 'tok' }), false);
  assert.equal(isWhatsappCloudConfigured({ WHATSAPP_PHONE_NUMBER_ID: '12345' }), false);
  assert.equal(
    isWhatsappCloudConfigured({ WHATSAPP_ACCESS_TOKEN: 'tok', WHATSAPP_PHONE_NUMBER_ID: '12345' }),
    true,
  );

  assert.deepEqual(getExternalTransportReadiness({}), {
    whatsappCloud: false,
    whatsappWebhook: false,
    sms: false,
    push: false,
    email: false,
  });
  assert.deepEqual(
    getExternalTransportReadiness({
      WHATSAPP_ACCESS_TOKEN: 'tok',
      WHATSAPP_PHONE_NUMBER_ID: '123',
      WHATSAPP_APP_SECRET: 'sec',
      SMS_WEBHOOK_URL: 'https://sms.example.com/hook',
      SMS_API_KEY: 'sms-key',
      PUSH_WEBHOOK_URL: 'https://push.example.com/hook',
    }),
    { whatsappCloud: true, whatsappWebhook: true, sms: true, push: false, email: false },
  );
  assert.deepEqual(
    getExternalTransportReadiness({
      WHATSAPP_ACCESS_TOKEN: 'tok',
      WHATSAPP_PHONE_NUMBER_ID: '123',
      WHATSAPP_APP_SECRET: 'sec',
      SMS_WEBHOOK_URL: 'https://sms.example.com/hook',
      SMS_API_KEY: 'sms-key',
      PUSH_WEBHOOK_URL: 'https://push.example.com/hook',
      PUSH_API_KEY: 'push-key',
      EMAIL_WEBHOOK_URL: 'https://email.example.com/hook',
      EMAIL_API_KEY: 'email-key',
    }),
    { whatsappCloud: true, whatsappWebhook: true, sms: true, push: true, email: true },
  );
});

test('sendWhatsappCloudMessage fails closed when unconfigured or recipient is invalid', async () => {
  let called = false;
  const mockFetch: TransportFetchFn = async () => {
    called = true;
    return new Response('{}', { status: 200 });
  };

  assert.deepEqual(
    await sendWhatsappCloudMessage({ to: '+919876543210', text: 'Hi', env: {}, fetchFn: mockFetch }),
    { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null },
  );
  assert.equal(called, false);

  const env = { WHATSAPP_ACCESS_TOKEN: 'secret-token', WHATSAPP_PHONE_NUMBER_ID: '998877' };
  for (const badPhone of ['', '123456', 'abc1234567', '+1234567890123456']) {
    assert.deepEqual(
      await sendWhatsappCloudMessage({ to: badPhone, text: 'Hi', env, fetchFn: mockFetch }),
      { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null },
    );
  }
  assert.equal(called, false);
});

test('sendWhatsappCloudMessage sends real text/template payload and handles HTTP 500 & network errors', async () => {
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;
  const okFetch: TransportFetchFn = async (url, init) => {
    capturedUrl = url;
    capturedInit = init;
    return new Response(JSON.stringify({ messages: [{ id: 'wamid.HBgM123' }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const baseEnv = { WHATSAPP_ACCESS_TOKEN: 'tok-abc', WHATSAPP_PHONE_NUMBER_ID: '100200' };
  const textResult = await sendWhatsappCloudMessage({
    to: '+91 98765-43210',
    text: 'Fee reminder',
    env: baseEnv,
    fetchFn: okFetch,
  });
  assert.deepEqual(textResult, { ok: true, status: 'SENT', providerMessageId: 'wamid.HBgM123' });
  assert.equal(capturedUrl, 'https://graph.facebook.com/v21.0/100200/messages');
  assert.ok(capturedInit?.signal instanceof AbortSignal);
  assert.deepEqual(JSON.parse(String(capturedInit?.body)), {
    messaging_product: 'whatsapp',
    to: '919876543210',
    type: 'text',
    text: { body: 'Fee reminder' },
  });

  const tplResult = await sendWhatsappCloudMessage({
    to: '+14155550100',
    text: 'ignored',
    templateName: 'due_notice',
    env: {
      ...baseEnv,
      WHATSAPP_API_VERSION: 'v22.0',
      WHATSAPP_GRAPH_BASE_URL: 'https://graph.example.test///',
    },
    fetchFn: okFetch,
  });
  assert.equal(tplResult.ok, true);
  assert.equal(capturedUrl, 'https://graph.example.test/v22.0/100200/messages');
  assert.deepEqual(JSON.parse(String(capturedInit?.body)).template, {
    name: 'due_notice',
    language: { code: 'en' },
  });

  const missingIdFetch: TransportFetchFn = async () => new Response(JSON.stringify({}), { status: 200 });
  assert.deepEqual(
    await sendWhatsappCloudMessage({ to: '+919876543210', text: 'Hi', env: baseEnv, fetchFn: missingIdFetch }),
    { ok: false, status: 'INVALID_PROVIDER_RESPONSE', providerMessageId: null },
  );

  const err500Fetch: TransportFetchFn = async () => new Response('boom', { status: 500 });
  assert.deepEqual(
    await sendWhatsappCloudMessage({ to: '+919876543210', text: 'Hi', env: baseEnv, fetchFn: err500Fetch }),
    { ok: false, status: 'HTTP_500', providerMessageId: null },
  );

  const netErrFetch: TransportFetchFn = async () => {
    throw new TypeError('fetch failed');
  };
  assert.deepEqual(
    await sendWhatsappCloudMessage({ to: '+919876543210', text: 'Hi', env: baseEnv, fetchFn: netErrFetch }),
    { ok: false, status: 'NETWORK_ERROR', providerMessageId: null },
  );
});

test('sendSmsViaWebhook & sendPushViaWebhook handle missing env, success, HTTP 500, and network error', async () => {
  let called = false;
  const untouched: TransportFetchFn = async () => {
    called = true;
    return new Response('{}', { status: 200 });
  };
  assert.deepEqual(
    await sendSmsViaWebhook({ to: '+919876543210', text: 'OTP', env: {}, fetchFn: untouched }),
    { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null },
  );
  assert.deepEqual(
    await sendPushViaWebhook({ to: 'fcm-tok', title: 'Hi', body: 'Msg', env: {}, fetchFn: untouched }),
    { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null },
  );
  assert.equal(called, false);

  const smsEnv = { SMS_WEBHOOK_URL: 'https://sms.example.test/send', SMS_API_KEY: 'sms-k' };
  const pushEnv = { PUSH_WEBHOOK_URL: 'https://push.example.test/send', PUSH_API_KEY: 'push-k' };

  assert.deepEqual(
    await sendSmsViaWebhook({ to: '123', text: 'OTP', env: smsEnv, fetchFn: untouched }),
    { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null },
  );
  assert.deepEqual(
    await sendPushViaWebhook({ to: '   ', title: 'Hi', body: 'Msg', env: pushEnv, fetchFn: untouched }),
    { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null },
  );

  const smsOk: TransportFetchFn = async (_url, init) => {
    assert.ok(init?.signal instanceof AbortSignal);
    return new Response(JSON.stringify({ id: 'sms-001' }), { status: 202 });
  };
  assert.deepEqual(
    await sendSmsViaWebhook({ to: '+919876543210', text: 'OTP', env: smsEnv, fetchFn: smsOk }),
    { ok: true, status: 'SENT', providerMessageId: 'sms-001' },
  );

  const pushOk: TransportFetchFn = async (_url, init) => {
    assert.ok(init?.signal instanceof AbortSignal);
    return new Response(JSON.stringify({ messageId: 'push-002' }), { status: 200 });
  };
  assert.deepEqual(
    await sendPushViaWebhook({
      to: 'fcm-token-1',
      title: 'Alert',
      body: 'Seat ready',
      data: { ref: 'seat-9' },
      env: pushEnv,
      fetchFn: pushOk,
    }),
    { ok: true, status: 'SENT', providerMessageId: 'push-002' },
  );

  const fail500: TransportFetchFn = async () => new Response('err', { status: 500 });
  const failNet: TransportFetchFn = async () => {
    throw new Error('ECONNRESET');
  };
  assert.deepEqual(
    await sendSmsViaWebhook({ to: '+919876543210', text: 'OTP', env: smsEnv, fetchFn: fail500 }),
    { ok: false, status: 'HTTP_500', providerMessageId: null },
  );
  assert.deepEqual(
    await sendPushViaWebhook({ to: 'fcm-token-1', title: 'A', body: 'B', env: pushEnv, fetchFn: failNet }),
    { ok: false, status: 'NETWORK_ERROR', providerMessageId: null },
  );

  // Email webhook adapter checks
  assert.deepEqual(
    await sendEmailViaWebhook({ to: 'a@example.com', subject: 'Hi', text: 'Body', env: {}, fetchFn: untouched }),
    { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null },
  );
  const emailEnv = { EMAIL_WEBHOOK_URL: 'https://email.example.test/send', EMAIL_API_KEY: 'email-k' };
  assert.deepEqual(
    await sendEmailViaWebhook({ to: 'not-an-email', subject: 'Hi', text: 'Body', env: emailEnv, fetchFn: untouched }),
    { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null },
  );
  const emailOk: TransportFetchFn = async (_url, init) => {
    assert.ok(init?.signal instanceof AbortSignal);
    return new Response(JSON.stringify({ id: 'mail-003' }), { status: 202 });
  };
  assert.deepEqual(
    await sendEmailViaWebhook({ to: 'student@example.com', subject: 'Fee Due', text: 'Please pay', env: emailEnv, fetchFn: emailOk }),
    { ok: true, status: 'SENT', providerMessageId: 'mail-003' },
  );
});

test('verifyWhatsappWebhookSignature validates HMAC-SHA256 and fails closed on tampering/malformed inputs', () => {
  const secret = 'wa-app-secret-123';
  const rawBody = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });
  const validSig = signPayload(rawBody, secret);

  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: validSig, appSecret: secret }), true);
  assert.equal(
    verifyWhatsappWebhookSignature({ rawBody: Buffer.from(rawBody, 'utf8'), signatureHeader: validSig, appSecret: secret }),
    true,
  );
  assert.equal(verifyWhatsappWebhookSignature({ rawBody: `${rawBody} `, signatureHeader: validSig, appSecret: secret }), false);

  const lastChar = validSig.endsWith('0') ? '1' : '0';
  const tamperedSig = `${validSig.slice(0, -1)}${lastChar}`;
  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: tamperedSig, appSecret: secret }), false);
  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: 'sha256=abcd', appSecret: secret }), false);
  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: `sha1=${'a'.repeat(40)}`, appSecret: secret }), false);
  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: `sha256=${'g'.repeat(64)}`, appSecret: secret }), false);
  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: validSig, appSecret: '' }), false);
  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: validSig, appSecret: undefined }), false);
  assert.equal(verifyWhatsappWebhookSignature({ rawBody, signatureHeader: undefined, appSecret: secret }), false);
});
