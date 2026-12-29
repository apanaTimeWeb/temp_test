// RESPONSIBILITY: Real lightweight TCP/TLS RESP PING probe for Redis health monitoring (zero external deps, credential-safe).
// FLOW: SuperadminSystemHealthOverviewService -> probeRedisAsync -> Redis server or DISABLED/DOWN

import net from 'node:net';
import tls from 'node:tls';

export interface RedisProbeResult {
  readonly status: 'UP' | 'DOWN' | 'DISABLED';
  readonly latencyMs: number | null;
  readonly host: string;
}

export function sanitizeRedisHostLabel(rawUrl: string | undefined): string {
  if (!rawUrl) return 'Configured';
  try {
    return new URL(rawUrl).host || 'Configured';
  } catch {
    return 'Configured';
  }
}

export async function probeRedisAsync(rawUrl: string | undefined, redisEnabledFlag: boolean, timeoutMs = 600): Promise<RedisProbeResult> {
  if (!redisEnabledFlag) {
    return { status: 'DISABLED', latencyMs: null, host: rawUrl ? sanitizeRedisHostLabel(rawUrl) : 'Not Configured' };
  }
  const targetUrl = rawUrl?.trim() || 'redis://127.0.0.1:6379';
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return { status: 'DOWN', latencyMs: null, host: 'Invalid URL' };
  }
  const host = parsed.hostname || '127.0.0.1';
  const port = Number(parsed.port || (parsed.protocol === 'rediss:' ? 6380 : 6379));
  const useTls = parsed.protocol === 'rediss:';
  const displayHost = parsed.host || `${host}:${port}`;
  const password = parsed.password ? decodeURIComponent(parsed.password) : '';
  const username = parsed.username ? decodeURIComponent(parsed.username) : '';

  const encodeCmd = (...args: string[]) =>
    `*${args.length}\r\n${args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('')}`;

  return new Promise<RedisProbeResult>((resolve) => {
    const started = performance.now();
    let settled = false;
    let buf = '';
    let sentPing = !password;

    const finish = (status: 'UP' | 'DOWN', socket: net.Socket | tls.TLSSocket) => {
      if (settled) return;
      settled = true;
      socket.removeAllListeners();
      socket.destroy();
      const latencyMs = status === 'UP' ? Math.max(0.1, Math.round((performance.now() - started) * 10) / 10) : null;
      resolve({ status, latencyMs, host: displayHost });
    };

    const socket = useTls ? tls.connect({ host, port, timeout: timeoutMs }) : net.createConnection({ host, port, timeout: timeoutMs });
    socket.setTimeout(timeoutMs);
    socket.on('timeout', () => finish('DOWN', socket));
    socket.on('error', () => finish('DOWN', socket));
    socket.on('connect', () => {
      if (password) socket.write(username ? encodeCmd('AUTH', username, password) : encodeCmd('AUTH', password));
      else socket.write(encodeCmd('PING'));
    });
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      if (!sentPing) {
        if (buf.startsWith('+OK')) {
          sentPing = true;
          buf = '';
          socket.write(encodeCmd('PING'));
        } else if (buf.startsWith('-')) {
          finish('DOWN', socket);
        }
        return;
      }
      if (buf.includes('+PONG')) finish('UP', socket);
      else if (buf.startsWith('-')) finish('DOWN', socket);
    });
  });
}
