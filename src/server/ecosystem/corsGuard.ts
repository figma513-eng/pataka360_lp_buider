import type { NextFunction, Request, Response } from 'express';

/**
 * Normalizes and validates an origin pattern for cross-subdomain / cross-domain frontends.
 * Supports exact origins (e.g. "https://design.idea.id", "http://localhost:5174")
 * and explicit wildcard subdomains (e.g. "https://*.idea.id").
 * Explicitly rejects bare "*" to prevent wildcard CORS on authenticated APIs.
 */
export function normalizeAllowedOriginPattern(raw: string): string | null {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '*') return null;

  // Wildcard subdomain pattern: https://*.example.com or http://*.example.local:5173
  const wildcardMatch = /^(https?):\/\/\*\.([a-z0-9-]+(?:\.[a-z0-9-]+)+)(:\d{1,5})?$/i.exec(trimmed);
  if (wildcardMatch) {
    const proto = wildcardMatch[1].toLowerCase();
    const baseDomain = wildcardMatch[2].toLowerCase();
    const port = wildcardMatch[3] || '';
    return `${proto}://*.${baseDomain}${port}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname) return null;
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function parseAllowedOriginsEnv(): string[] {
  const raw = String(process.env.ECOSYSTEM_ALLOWED_ORIGINS || '').trim();
  if (!raw) return [];
  const results = new Set<string>();
  for (const part of raw.split(',')) {
    const normalized = normalizeAllowedOriginPattern(part);
    if (normalized) results.add(normalized);
  }
  return Array.from(results);
}

export function matchesAllowedOrigin(origin: string, patterns: string[]): boolean {
  const trimmed = String(origin || '').trim();
  if (!trimmed) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }
  const normalizedOrigin = parsed.origin.toLowerCase();
  const originProto = parsed.protocol.slice(0, -1).toLowerCase();
  const originHost = parsed.hostname.toLowerCase();
  const originPort = parsed.port ? `:${parsed.port}` : '';

  for (const pattern of patterns) {
    const clean = normalizeAllowedOriginPattern(pattern);
    if (!clean) continue;
    if (clean === normalizedOrigin) return true;

    const wild = /^(https?):\/\/\*\.([a-z0-9-]+(?:\.[a-z0-9-]+)+)(:\d{1,5})?$/i.exec(clean);
    if (wild) {
      const patProto = wild[1].toLowerCase();
      const baseDomain = wild[2].toLowerCase();
      const patPort = wild[3] || '';
      if (
        originProto === patProto &&
        originPort === patPort &&
        originHost.endsWith(`.${baseDomain}`) &&
        originHost.length > baseDomain.length + 1
      ) {
        return true;
      }
    }
  }
  return false;
}

const ALLOWED_CORS_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
const ALLOWED_CORS_HEADERS =
  'Content-Type, Authorization, X-Requested-With, X-Lynk-CSRF, X-Lynk-Requested-With, X-Request-Id';

export function createEcosystemCorsMiddleware(getDynamicOrigins: () => Promise<string[]>) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (!originHeader || !req.path.startsWith('/api/')) {
      next();
      return;
    }

    const envPatterns = parseAllowedOriginsEnv();
    let dbPatterns: string[] = [];
    try {
      dbPatterns = await getDynamicOrigins();
    } catch {
      dbPatterns = [];
    }
    const allPatterns = Array.from(new Set([...envPatterns, ...dbPatterns]));

    if (matchesAllowedOrigin(originHeader, allPatterns)) {
      res.setHeader('Access-Control-Allow-Origin', originHeader);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', ALLOWED_CORS_METHODS);
      res.setHeader('Access-Control-Allow-Headers', ALLOWED_CORS_HEADERS);
      res.setHeader('Access-Control-Expose-Headers', 'X-Request-Id');
      res.setHeader('Access-Control-Max-Age', '600');
      res.append('Vary', 'Origin');

      if (req.method.toUpperCase() === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    } else if (req.method.toUpperCase() === 'OPTIONS') {
      res.status(403).json({
        error: 'Origin tidak terdaftar pada allowlist CORS IDEA Ecosystem.',
        code: 'CORS_ORIGIN_DENIED',
      });
      return;
    }

    next();
  };
}
