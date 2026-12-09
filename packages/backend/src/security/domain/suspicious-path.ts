export type SuspiciousCategory =
  | 'dotfile'
  | 'cms-scan'
  | 'backup-file'
  | 'traversal';

// 順序が優先度。叩き台なのでパターンは運用しながら足す。
const RULES: ReadonlyArray<readonly [SuspiciousCategory, RegExp]> = [
  ['traversal', /\.\.[/\\]|[/\\]\.\.(?:[/\\]|$)/],
  ['dotfile', /(?:^|\/)\.(?:env|git|aws|ssh|svn|htpasswd|npmrc|docker)/i],
  [
    'cms-scan',
    /wp-(?:admin|login|content|includes)|xmlrpc\.php|phpmyadmin|\.php$|\/cgi-bin\/|\/actuator/i,
  ],
  ['backup-file', /\.(?:sql|bak|old|orig|zip|tar|gz)$/i],
];

const safeDecode = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

export const detectSuspiciousPath = (
  rawPath: string,
): SuspiciousCategory | null => {
  const decoded = safeDecode(rawPath);
  for (const [category, pattern] of RULES) {
    if (pattern.test(decoded)) {
      return category;
    }
  }
  return null;
};
