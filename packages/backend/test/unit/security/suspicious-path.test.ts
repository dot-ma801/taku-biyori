import { describe, expect, it } from 'vitest';
import { detectSuspiciousPath } from '@/security/domain/suspicious-path';

describe('detectSuspiciousPath', () => {
  it.each([
    ['/.env', 'dotfile'],
    ['/api/.env.production', 'dotfile'],
    ['/.git/config', 'dotfile'],
    ['/wp-login.php', 'cms-scan'],
    ['/phpmyadmin/index.php', 'cms-scan'],
    ['/backup.sql', 'backup-file'],
    ['/api/../../etc/passwd', 'traversal'],
    ['/%2e%2e/%2e%2e/etc/passwd', 'traversal'],
    ['/%2eenv', 'dotfile'],
  ])('%s は %s として検知する', (path, category) => {
    // Arrange / Act
    const result = detectSuspiciousPath(path);

    // Assert
    expect(result).toBe(category);
  });

  it.each(['/api/health', '/api/game-sessions/abc', '/api/lobbies', '/'])(
    '%s は正常として扱う',
    (path) => {
      // Arrange / Act
      const result = detectSuspiciousPath(path);

      // Assert
      expect(result).toBeNull();
    },
  );

  it('不正な percent-encoding でも例外にしない', () => {
    // Arrange / Act
    const result = detectSuspiciousPath('/%E0%A4%A');

    // Assert
    expect(result).toBeNull();
  });
});
