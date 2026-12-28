// RESPONSIBILITY: Pure Node.js RFC 5321/3207 SMTP adapter supporting Gmail App Password (STARTTLS 587 / implicit TLS 465) with zero external deps.
// FLOW: ExternalNotificationDispatcher / PasswordRecoveryService -> sendEmailViaSmtp -> SMTP server (or fail-closed PROVIDER_NOT_CONFIGURED)

import { randomUUID } from 'node:crypto';
import net from 'node:net';
import tls from 'node:tls';

import type { ExternalTransportResult } from '@/core/notifications/adapters/core-whatsapp-cloud.adapter.js';

export interface SmtpConfig {
  readonly host: string;
  readonly port: number;
  readonly secure: boolean;
  readonly user: string;
  readonly pass: string;
  readonly from: string;
  readonly timeoutMs: number;
}

export interface SmtpSendInput {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html?: string;
  readonly env?: NodeJS.ProcessEnv;
}

const DEFAULT_SMTP_TIMEOUT_MS = 10_000;
const CRLF = '\r\n';
const EMAIL_HEADER_SAFE_RE = /[\r\n]/g;

/**
 * Resolves SMTP configuration from environment variables. Returns `null` when required keys are missing.
 */
export function resolveSmtpConfig(env: NodeJS.ProcessEnv = process.env): SmtpConfig | null {
  const host = (env.SMTP_HOST ?? '').trim();
  const user = (env.SMTP_USER ?? '').trim();
  const pass = (env.SMTP_PASS ?? '').replace(/\s+/g, '');
  const port = Number.parseInt((env.SMTP_PORT ?? '587').trim(), 10);
  const secure = (env.SMTP_SECURE ?? '').trim().toLowerCase() === 'true' || port === 465;
  const from = (env.SMTP_FROM ?? user).trim();
  const timeoutRaw = Number.parseInt((env.SMTP_TIMEOUT_MS ?? '').trim(), 10);
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw >= 1000 && timeoutRaw <= 30_000 ? timeoutRaw : DEFAULT_SMTP_TIMEOUT_MS;
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port <= 0 || port > 65535) {
    return null;
  }
  return { host, port, secure, user, pass, from, timeoutMs };
}

/** True when all required SMTP credentials (host/port/user/pass/from) are present. */
export function isSmtpConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return resolveSmtpConfig(env) !== null;
}

function sanitizeHeader(value: string): string {
  return value.replace(EMAIL_HEADER_SAFE_RE, ' ').trim();
}

function extractEmailAddress(addr: string): string {
  const match = /<([^<>]+)>/.exec(addr);
  return (match?.[1] ?? addr).trim();
}

function dotStuffBody(body: string): string {
  return body.replace(/\r?\n/g, CRLF).replace(/(^|\r\n)\./g, '$1..');
}

function buildMimeMessage(cfg: SmtpConfig, input: SmtpSendInput, messageId: string): string {
  const headers = [
    `From: ${sanitizeHeader(cfg.from)}`,
    `To: ${sanitizeHeader(input.to)}`,
    `Subject: ${sanitizeHeader(input.subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${messageId}@libraryos.local>`,
    'MIME-Version: 1.0',
  ];
  if (input.html) {
    const boundary = `los_${randomUUID().replace(/-/g, '')}`;
    headers.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);
    return [
      ...headers,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="utf-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      dotStuffBody(input.text),
      `--${boundary}`,
      'Content-Type: text/html; charset="utf-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      dotStuffBody(input.html),
      `--${boundary}--`,
      '',
    ].join(CRLF);
  }
  headers.push('Content-Type: text/plain; charset="utf-8"', 'Content-Transfer-Encoding: 8bit');
  return [...headers, '', dotStuffBody(input.text), ''].join(CRLF);
}

interface SmtpResponse {
  readonly code: number;
  readonly lines: readonly string[];
}

class SmtpSocketClient {
  private buffer = '';
  private socket: net.Socket | tls.TLSSocket;
  private waiter: { resolve: (res: SmtpResponse) => void; reject: (err: Error) => void; lines: string[] } | null = null;

  constructor(socket: net.Socket | tls.TLSSocket) {
    this.socket = socket;
    this.bindListeners(socket);
  }

  private bindListeners(sock: net.Socket | tls.TLSSocket): void {
    sock.on('data', (chunk: Buffer) => this.handleData(chunk.toString('utf8')));
    sock.on('error', (err: Error) => {
      if (this.waiter) {
        const w = this.waiter;
        this.waiter = null;
        w.reject(err);
      }
    });
    sock.on('close', () => {
      if (this.waiter) {
        const w = this.waiter;
        this.waiter = null;
        w.reject(new Error('SMTP_CONNECTION_CLOSED'));
      }
    });
  }

  private handleData(chunk: string): void {
    this.buffer += chunk;
    while (this.waiter) {
      const nlIdx = this.buffer.indexOf('\n');
      if (nlIdx === -1) break;
      const line = this.buffer.slice(0, nlIdx).replace(/\r$/, '');
      this.buffer = this.buffer.slice(nlIdx + 1);
      this.waiter.lines.push(line);
      const match = /^(\d{3})([ -])/.exec(line);
      if (match && match[2] === ' ') {
        const w = this.waiter;
        this.waiter = null;
        w.resolve({ code: Number.parseInt(match[1], 10), lines: w.lines });
      }
    }
  }

  readResponse(): Promise<SmtpResponse> {
    if (this.waiter) return Promise.reject(new Error('SMTP_CONCURRENT_WAIT'));
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject, lines: [] };
      this.handleData('');
    });
  }

  async command(line: string, expectedCodes: readonly number[]): Promise<SmtpResponse> {
    this.socket.write(`${line}${CRLF}`);
    const res = await this.readResponse();
    if (!expectedCodes.includes(res.code)) {
      throw new Error(`SMTP_ERROR_${res.code}`);
    }
    return res;
  }

  async writeDataAndFinish(mimePayload: string): Promise<SmtpResponse> {
    this.socket.write(`${mimePayload}${CRLF}.${CRLF}`);
    const res = await this.readResponse();
    if (res.code !== 250) {
      throw new Error(`SMTP_DATA_ERROR_${res.code}`);
    }
    return res;
  }

  async upgradeToTls(host: string, timeoutMs: number): Promise<void> {
    const plain = this.socket;
    plain.removeAllListeners('data');
    plain.removeAllListeners('error');
    plain.removeAllListeners('close');
    const upgraded = await new Promise<tls.TLSSocket>((resolve, reject) => {
      const tlsSock = tls.connect({ socket: plain, servername: host, rejectUnauthorized: true }, () => resolve(tlsSock));
      tlsSock.setTimeout(timeoutMs, () => tlsSock.destroy(new Error('SMTP_TLS_TIMEOUT')));
      tlsSock.once('error', reject);
    });
    this.buffer = '';
    this.socket = upgraded;
    this.bindListeners(upgraded);
  }

  close(): void {
    try {
      this.socket.end();
    } catch {
      this.socket.destroy();
    }
  }
}

function openSocket(cfg: SmtpConfig): Promise<net.Socket | tls.TLSSocket> {
  return new Promise((resolve, reject) => {
    const onError = (err: Error) => reject(err);
    const sock = cfg.secure
      ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host, rejectUnauthorized: true }, () => {
          sock.removeListener('error', onError);
          resolve(sock);
        })
      : net.createConnection({ host: cfg.host, port: cfg.port }, () => {
          sock.removeListener('error', onError);
          resolve(sock);
        });
    sock.setTimeout(cfg.timeoutMs, () => sock.destroy(new Error('SMTP_TIMEOUT')));
    sock.once('error', onError);
  });
}

/**
 * Sends a single email over SMTP using pure Node.js networking (`AUTH LOGIN`).
 * Fails closed with `PROVIDER_NOT_CONFIGURED` when `SMTP_*` env vars are unset.
 */
export async function sendEmailViaSmtp(input: SmtpSendInput): Promise<ExternalTransportResult> {
  const cfg = resolveSmtpConfig(input.env);
  if (!cfg) {
    return { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null };
  }
  const toAddr = extractEmailAddress(input.to);
  const fromAddr = extractEmailAddress(cfg.from);
  if (!toAddr || !toAddr.includes('@')) {
    return { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null };
  }
  const messageId = randomUUID();
  let client: SmtpSocketClient | null = null;
  try {
    const sock = await openSocket(cfg);
    client = new SmtpSocketClient(sock);
    const greeting = await client.readResponse();
    if (greeting.code !== 220) throw new Error(`SMTP_GREETING_${greeting.code}`);
    await client.command('EHLO libraryos.local', [250]);
    if (!cfg.secure) {
      await client.command('STARTTLS', [220]);
      await client.upgradeToTls(cfg.host, cfg.timeoutMs);
      await client.command('EHLO libraryos.local', [250]);
    }
    await client.command('AUTH LOGIN', [334]);
    await client.command(Buffer.from(cfg.user, 'utf8').toString('base64'), [334]);
    await client.command(Buffer.from(cfg.pass, 'utf8').toString('base64'), [235]);
    await client.command(`MAIL FROM:<${fromAddr}>`, [250]);
    await client.command(`RCPT TO:<${toAddr}>`, [250, 251]);
    await client.command('DATA', [354]);
    const mime = buildMimeMessage(cfg, input, messageId);
    await client.writeDataAndFinish(mime);
    await client.command('QUIT', [221, 250]).catch(() => undefined);
    return { ok: true, status: 'SENT', providerMessageId: messageId };
  } catch (err) {
    const code = err instanceof Error ? err.message.slice(0, 80) : 'SMTP_SEND_FAILED';
    return { ok: false, status: code, providerMessageId: null };
  } finally {
    client?.close();
  }
}
