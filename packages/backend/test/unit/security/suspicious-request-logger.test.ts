import { describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import {
  suspiciousRequestLogger,
  type SuspiciousRequestEvent,
} from '@/security/presentation/controller/middleware/suspicious-request-logger';

const setup = () => {
  const report = vi.fn<(event: SuspiciousRequestEvent) => void>();
  const app = new Hono();
  app.use('*', suspiciousRequestLogger({ report }));
  app.get('/api/health', (c) => c.json({ ok: true }));
  return { app, report };
};

describe('suspiciousRequestLogger', () => {
  it('不審なパスを status・ip 付きで報告し、レスポンスは変えない', async () => {
    // Arrange
    const { app, report } = setup();

    // Act
    const res = await app.request('/.env?token=secret', {
      headers: {
        'x-forwarded-for': '203.0.113.9, 10.0.0.1',
        'user-agent': 'curl/8',
      },
    });

    // Assert
    expect(res.status).toBe(404);
    expect(report).toHaveBeenCalledOnce();
    expect(report.mock.calls[0]?.[0]).toMatchObject({
      category: 'dotfile',
      method: 'GET',
      path: '/.env',
      status: 404,
      ip: '203.0.113.9',
      userAgent: 'curl/8',
    });
  });

  it('クエリ文字列は記録しない', async () => {
    // Arrange
    const { app, report } = setup();

    // Act
    await app.request('/.env?token=secret');

    // Assert
    expect(JSON.stringify(report.mock.calls)).not.toContain('secret');
  });

  it('正常なリクエストは報告しない', async () => {
    // Arrange
    const { app, report } = setup();

    // Act
    await app.request('/api/health');

    // Assert
    expect(report).not.toHaveBeenCalled();
  });

  it('report が例外を投げてもリクエストを落とさない', async () => {
    // Arrange
    const app = new Hono();
    app.use(
      '*',
      suspiciousRequestLogger({
        report: () => {
          throw new Error('boom');
        },
      }),
    );

    // Act
    const res = await app.request('/.env');

    // Assert
    expect(res.status).toBe(404);
  });
});
