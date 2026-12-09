import type { MiddlewareHandler } from 'hono';
import {
  detectSuspiciousPath,
  type SuspiciousCategory,
} from '@/security/domain/suspicious-path';

export interface SuspiciousRequestEvent {
  at: string;
  category: SuspiciousCategory;
  method: string;
  path: string;
  status: number;
  ip: string | null;
  userAgent: string | null;
}

export interface SuspiciousRequestLoggerOptions {
  report?: (event: SuspiciousRequestEvent) => void | Promise<void>;
}

// Vercel のログは保持が短い。DB や外部サービスへ送る場合はここを差し替える。
const consoleReport = (event: SuspiciousRequestEvent) => {
  console.warn(JSON.stringify({ type: 'suspicious-request', ...event }));
};

const clip = (value: string | undefined, max: number) =>
  value?.slice(0, max) ?? null;

export const suspiciousRequestLogger = (
  options: SuspiciousRequestLoggerOptions = {},
): MiddlewareHandler => {
  const report = options.report ?? consoleReport;

  return async (c, next) => {
    // c.req.path はクエリを含まない（トークン等をログに残さない）
    const path = c.req.path;
    const category = detectSuspiciousPath(path);

    await next();

    if (category === null) {
      return;
    }
    try {
      await report({
        at: new Date().toISOString(),
        category,
        method: c.req.method,
        path: clip(path, 200) ?? '',
        status: c.res.status,
        ip: clip(c.req.header('x-forwarded-for')?.split(',')[0]?.trim(), 64),
        userAgent: clip(c.req.header('user-agent'), 200),
      });
    } catch {
      // 記録の失敗でリクエストを落とさない
    }
  };
};
