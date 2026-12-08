import crypto from 'node:crypto';
import type { Express, NextFunction, Response } from 'express';
import {
  createSession,
  deleteSessionByToken,
  getUserByEmail,
  updateUserLoginTime,
  verifyPassword,
} from '../../db/repository.ts';
import type {
  AiProviderType,
  DesignPinterestReference,
  DesignProjectRecord,
  EcosystemMeResponse,
  UserDesignAiKeyRecord,
} from '../../types/ecosystem.ts';
import { asyncHandler } from '../errors.ts';
import { authRateLimiter } from '../rateLimiter.ts';
import {
  executeDesignAiAction,
  resolveProviderBaseUrl,
  testAiProviderConnection,
  type DesignAiActionType,
} from './aiProviderClient.ts';
import type { EcosystemAuthRequest } from './controlCenterRoutes.ts';
import { decryptVaultSecret, encryptVaultSecret, maskVaultSecret } from './cryptoVault.ts';
import {
  deleteDesignAsset,
  deleteDesignProject,
  deleteUserAiKey,
  detectImageMimeFromMagicBytes,
  getDesignProjectWithRevisions,
  getDesignTemplateById,
  getEcosystemSettings,
  getUserDesignStorageBytes,
  listAiProvidersInternal,
  listDesignAssets,
  listDesignProjects,
  listDesignTemplates,
  listEcosystemPackages,
  listEcosystemProducts,
  listUserAiKeysInternal,
  readDesignAssetBinary,
  resolveEffectiveDesignEntitlements,
  saveDesignAsset,
  stripEncryptedField,
  upsertDesignProject,
  upsertDesignTemplate,
  upsertUserAiKeyInternal,
} from './ecosystemRepository.ts';

export interface DesignRouteDeps {
  getClientIp: (req: EcosystemAuthRequest) => string;
}

const MAX_DESIGN_ASSET_BYTES = 10 * 1024 * 1024; // 10 MB

function requireSignedIn(req: EcosystemAuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({
      error: 'Sesi login diperlukan untuk mengakses layanan IDEA Ecosystem.',
      code: 'AUTH_REQUIRED',
    });
    return;
  }
  if (!req.authUser.isActive) {
    res.status(403).json({
      error: 'Akun Anda berstatus nonaktif.',
      code: 'ACCOUNT_DISABLED',
    });
    return;
  }
  next();
}

function isOfficialPinterestUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'pinterest.com' ||
      host.endsWith('.pinterest.com') ||
      host === 'pin.it' ||
      host === 'i.pinimg.com'
    );
  } catch {
    return false;
  }
}

async function buildEcosystemMePayload(user: NonNullable<EcosystemAuthRequest['authUser']>): Promise<EcosystemMeResponse> {
  const isSuperAdmin = user.role === 'super_admin';
  const [entitlements, storageUsedBytes, projects, products, settings] = await Promise.all([
    resolveEffectiveDesignEntitlements(user.id, isSuperAdmin),
    getUserDesignStorageBytes(user.id),
    listDesignProjects(user.id),
    listEcosystemProducts(),
    getEcosystemSettings(),
  ]);

  const studioEnabled =
    isSuperAdmin ||
    Boolean(user.permissions?.editor || user.permissions?.projects || user.unitScope === 'all') ||
    (Array.isArray(user.unitScope) && user.unitScope.length > 0);

  return {
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      isActive: user.isActive,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt ?? undefined,
    },
    ideaStudioAccess: {
      enabled: studioEnabled,
      role: user.role,
      permissions: user.permissions,
      unitScope: user.unitScope,
      planTier: user.planTier ?? 'free',
      maxSites: user.maxSites ?? 3,
      subscriptionExpiresAt: user.subscriptionExpiresAt ?? null,
    },
    ideaDesignAccess: {
      enabled: entitlements.enabled,
      subscription: entitlements.subscription,
      effectivePackage: entitlements.effectivePackage,
      storageUsedBytes,
      projectCount: projects.length,
    },
    controlCenterAccess: {
      enabled: isSuperAdmin,
      reason: isSuperAdmin ? 'super_admin' : 'none',
    },
    products,
    showProductSelector: settings.enableProductSelector && studioEnabled && entitlements.enabled,
  };
}

export function registerEcosystemAndDesignRoutes(app: Express, deps: DesignRouteDeps): void {
  // ============================================================
  // 1. Cross-Subdomain / Cross-Domain Auth Compatibility Layer
  //    Reuses existing IDEA Studio users & sessions table without modifying /api/auth/login
  // ============================================================
  app.post(
    '/api/ecosystem/auth/exchange',
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as { email?: string; password?: string };
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const clientIp = deps.getClientIp(req);

      const ipLimit = authRateLimiter.consume(`eco_login_ip:${clientIp}`, 20, 5 * 60_000);
      const acctLimit = email
        ? authRateLimiter.consume(`eco_login_acct:${clientIp}:${email}`, 10, 5 * 60_000)
        : { allowed: true, retryAfterSeconds: 0, remaining: 10 };

      if (!ipLimit.allowed || !acctLimit.allowed) {
        const retryAfter = Math.max(ipLimit.retryAfterSeconds, acctLimit.retryAfterSeconds);
        res.setHeader('Retry-After', String(retryAfter));
        return res.status(429).json({
          error: `Terlalu banyak percobaan login. Coba lagi dalam ${retryAfter} detik.`,
          code: 'RATE_LIMITED',
        });
      }

      if (!email || !password) {
        return res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
      }

      const user = await getUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: 'Email atau kata sandi salah.' });
      }
      if (!user.isActive) {
        return res.status(403).json({
          error: 'Akun Anda berstatus nonaktif.',
          code: 'ACCOUNT_DISABLED',
        });
      }

      authRateLimiter.resetKey(`eco_login_acct:${clientIp}:${email}`);
      await updateUserLoginTime(user.id);
      const { rawToken, expiresAt } = await createSession({
        userId: user.id,
        userAgent: String(req.headers['user-agent'] || ''),
        ipAddress: clientIp === 'unknown' ? '' : clientIp,
      });

      const profile = await buildEcosystemMePayload(user);
      return res.json({
        ...profile,
        tokenType: 'Bearer',
        accessToken: rawToken,
        expiresAt,
      });
    })
  );

  app.post(
    '/api/ecosystem/auth/logout',
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      if (req.authToken) {
        await deleteSessionByToken(req.authToken);
      }
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/ecosystem/me',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const payload = await buildEcosystemMePayload(req.authUser!);
      res.json(payload);
    })
  );

  // Public catalog of active IDEA Design packages (for pricing pages on separate frontends)
  app.get(
    '/api/design/packages',
    asyncHandler(async (_req, res) => {
      const packages = (await listEcosystemPackages('idea_design')).filter((p) => p.isActive);
      res.json({ ok: true, packages });
    })
  );

  // ============================================================
  // 2. IDEA Design Projects (Fabric.js JSON, Autosave & Restore)
  // ============================================================
  app.get(
    '/api/design/projects',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const [projects, entitlements] = await Promise.all([
        listDesignProjects(req.authUser!.id),
        resolveEffectiveDesignEntitlements(req.authUser!.id, req.authUser!.role === 'super_admin'),
      ]);
      // Section 14: Data proyek tetap tersedia setelah subscription berakhir (read-only access)
      res.json({
        ok: true,
        readOnly: !entitlements.enabled,
        projects,
      });
    })
  );

  app.post(
    '/api/design/projects',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const entitlements = await resolveEffectiveDesignEntitlements(
        user.id,
        user.role === 'super_admin'
      );
      if (!entitlements.enabled) {
        return res.status(403).json({
          error: 'Langganan IDEA Design aktif diperlukan untuk membuat proyek baru.',
          code: 'DESIGN_SUBSCRIPTION_REQUIRED',
        });
      }

      const existingProjects = await listDesignProjects(user.id);
      if (existingProjects.length >= entitlements.effectivePackage.maxProjects) {
        return res.status(403).json({
          error: `Batas maksimal ${entitlements.effectivePackage.maxProjects} proyek pada paket ${entitlements.effectivePackage.name} telah tercapai.`,
          code: 'PROJECT_LIMIT_REACHED',
        });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const title = String(body.title || 'Desain Baru').trim().slice(0, 120) || 'Desain Baru';
      const platform = (['instagram', 'facebook', 'whatsapp', 'youtube', 'website', 'other'].includes(
        String(body.platform || '')
      )
        ? body.platform
        : 'instagram') as DesignProjectRecord['platform'];
      const designType = String(body.designType || 'Promosi produk').trim().slice(0, 60);

      let fabricJson: Record<string, unknown> =
        body.fabricJson && typeof body.fabricJson === 'object'
          ? (body.fabricJson as Record<string, unknown>)
          : { version: '6.0.0', background: '#FFFFFF', objects: [] };
      let dimensions = {
        width: Math.max(100, Math.min(4096, Math.round(Number((body.dimensions as { width?: number })?.width ?? 1080)))),
        height: Math.max(100, Math.min(4096, Math.round(Number((body.dimensions as { height?: number })?.height ?? 1080)))),
        aspectLabel: String((body.dimensions as { aspectLabel?: string })?.aspectLabel || '1:1').slice(0, 20),
      };
      let sourceTemplateId: string | null = null;

      if (typeof body.sourceTemplateId === 'string' && body.sourceTemplateId.trim()) {
        const tpl = await getDesignTemplateById(body.sourceTemplateId.trim());
        if (!tpl || !tpl.isActive) {
          return res.status(404).json({ error: 'Template tidak ditemukan atau nonaktif.' });
        }
        if (tpl.tier === 'premium' && !entitlements.effectivePackage.features.premiumTemplates) {
          return res.status(403).json({
            error: 'Template Premium memerlukan paket IDEA Plus Asisten atau IDEA Plus Setting API.',
            code: 'PREMIUM_TEMPLATE_LOCKED',
          });
        }
        sourceTemplateId = tpl.id;
        fabricJson = JSON.parse(JSON.stringify(tpl.fabricJson));
        dimensions = { ...tpl.dimensions };
        await upsertDesignTemplate({ ...tpl, usageCount: tpl.usageCount + 1 });
      }

      const now = Date.now();
      const project: DesignProjectRecord = {
        id: `dproj_${crypto.randomBytes(6).toString('hex')}`,
        ownerUserId: user.id,
        title,
        platform,
        designType,
        dimensions,
        fabricJson,
        thumbnailDataUrl: String(body.thumbnailDataUrl || '').slice(0, 500_000),
        sourceTemplateId,
        pinterestRefs: [],
        assistantHistory: [],
        revision: 1,
        lastAutosavedAt: now,
        createdAt: now,
        updatedAt: now,
      };

      const saved = await upsertDesignProject(project, [
        { revision: 1, fabricJson, dimensions, savedAt: now },
      ]);
      return res.status(201).json({ ok: true, project: saved });
    })
  );

  app.get(
    '/api/design/projects/:projectId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const found = await getDesignProjectWithRevisions(String(req.params.projectId || ''));
      if (!found || found.project.ownerUserId !== req.authUser!.id) {
        return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      }
      return res.json({
        ok: true,
        project: found.project,
        revisions: found.revisions.map((r) => ({
          revision: r.revision,
          dimensions: r.dimensions,
          savedAt: r.savedAt,
        })),
      });
    })
  );

  app.patch(
    '/api/design/projects/:projectId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const entitlements = await resolveEffectiveDesignEntitlements(
        user.id,
        user.role === 'super_admin'
      );
      if (!entitlements.enabled) {
        return res.status(403).json({
          error: 'Langganan aktif diperlukan untuk mengubah proyek desain.',
          code: 'DESIGN_SUBSCRIPTION_REQUIRED',
        });
      }
      const found = await getDesignProjectWithRevisions(String(req.params.projectId || ''));
      if (!found || found.project.ownerUserId !== user.id) {
        return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const nextRevision = found.project.revision + 1;
      const now = Date.now();
      const nextFabric =
        body.fabricJson && typeof body.fabricJson === 'object'
          ? (body.fabricJson as Record<string, unknown>)
          : found.project.fabricJson;
      const nextDims =
        body.dimensions && typeof body.dimensions === 'object'
          ? {
              width: Math.max(
                100,
                Math.min(4096, Math.round(Number((body.dimensions as { width?: number }).width ?? found.project.dimensions.width)))
              ),
              height: Math.max(
                100,
                Math.min(4096, Math.round(Number((body.dimensions as { height?: number }).height ?? found.project.dimensions.height)))
              ),
              aspectLabel: String(
                (body.dimensions as { aspectLabel?: string }).aspectLabel ||
                  found.project.dimensions.aspectLabel
              ).slice(0, 20),
            }
          : found.project.dimensions;

      const updated: DesignProjectRecord = {
        ...found.project,
        ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim().slice(0, 120) } : {}),
        ...(typeof body.designType === 'string' ? { designType: body.designType.trim().slice(0, 60) } : {}),
        ...(typeof body.thumbnailDataUrl === 'string'
          ? { thumbnailDataUrl: body.thumbnailDataUrl.slice(0, 500_000) }
          : {}),
        ...(Array.isArray(body.assistantHistory)
          ? { assistantHistory: body.assistantHistory.slice(-100) as DesignProjectRecord['assistantHistory'] }
          : {}),
        dimensions: nextDims,
        fabricJson: nextFabric,
        revision: nextRevision,
        lastAutosavedAt: now,
      };

      const saved = await upsertDesignProject(updated, [
        ...found.revisions,
        { revision: nextRevision, fabricJson: nextFabric, dimensions: nextDims, savedAt: now },
      ]);
      return res.json({ ok: true, project: saved });
    })
  );

  app.post(
    '/api/design/projects/:projectId/autosave',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const entitlements = await resolveEffectiveDesignEntitlements(
        user.id,
        user.role === 'super_admin'
      );
      if (!entitlements.enabled) {
        return res.status(403).json({
          error: 'Langganan aktif diperlukan untuk autosave ke cloud.',
          code: 'DESIGN_SUBSCRIPTION_REQUIRED',
        });
      }
      const found = await getDesignProjectWithRevisions(String(req.params.projectId || ''));
      if (!found || found.project.ownerUserId !== user.id) {
        return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      }
      const body = (req.body || {}) as {
        fabricJson?: Record<string, unknown>;
        thumbnailDataUrl?: string;
        assistantHistory?: DesignProjectRecord['assistantHistory'];
      };
      if (!body.fabricJson || typeof body.fabricJson !== 'object') {
        return res.status(400).json({ error: 'fabricJson wajib dikirim untuk autosave.' });
      }
      const now = Date.now();
      const nextRev = found.project.revision + 1;
      const saved = await upsertDesignProject(
        {
          ...found.project,
          fabricJson: body.fabricJson,
          ...(typeof body.thumbnailDataUrl === 'string'
            ? { thumbnailDataUrl: body.thumbnailDataUrl.slice(0, 500_000) }
            : {}),
          ...(Array.isArray(body.assistantHistory)
            ? { assistantHistory: body.assistantHistory.slice(-100) }
            : {}),
          revision: nextRev,
          lastAutosavedAt: now,
        },
        [
          ...found.revisions,
          {
            revision: nextRev,
            fabricJson: body.fabricJson,
            dimensions: found.project.dimensions,
            savedAt: now,
          },
        ]
      );
      return res.json({ ok: true, revision: saved.revision, lastAutosavedAt: saved.lastAutosavedAt });
    })
  );

  app.post(
    '/api/design/projects/:projectId/restore',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const found = await getDesignProjectWithRevisions(String(req.params.projectId || ''));
      if (!found || found.project.ownerUserId !== user.id) {
        return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      }
      const targetRevision = Number((req.body as { revision?: number })?.revision);
      const snap =
        found.revisions.find((r) => r.revision === targetRevision) ??
        found.revisions[found.revisions.length - 1];
      if (!snap) {
        return res.status(404).json({ error: 'Snapshot revisi untuk dipulihkan tidak ditemukan.' });
      }
      const now = Date.now();
      const nextRev = found.project.revision + 1;
      const restored = await upsertDesignProject(
        {
          ...found.project,
          fabricJson: JSON.parse(JSON.stringify(snap.fabricJson)),
          dimensions: { ...snap.dimensions },
          revision: nextRev,
          lastAutosavedAt: now,
        },
        [
          ...found.revisions,
          {
            revision: nextRev,
            fabricJson: snap.fabricJson,
            dimensions: snap.dimensions,
            savedAt: now,
          },
        ]
      );
      return res.json({ ok: true, restoredFromRevision: snap.revision, project: restored });
    })
  );

  app.delete(
    '/api/design/projects/:projectId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const deleted = await deleteDesignProject(String(req.params.projectId || ''), req.authUser!.id);
      if (!deleted) return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      return res.json({ ok: true });
    })
  );

  // ============================================================
  // 3. IDEA Design Templates (Consumer Catalog with Free/Premium Gating)
  // ============================================================
  app.get(
    '/api/design/templates',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const entitlements = await resolveEffectiveDesignEntitlements(
        req.authUser!.id,
        req.authUser!.role === 'super_admin'
      );
      const templates = await listDesignTemplates({
        activeOnly: true,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        platform: typeof req.query.platform === 'string' ? req.query.platform : undefined,
      });

      const canUsePremium = entitlements.effectivePackage.features.premiumTemplates;
      res.json({
        ok: true,
        templates: templates.map((t) => ({
          ...t,
          locked: t.tier === 'premium' && !canUsePremium,
          fabricJson: t.tier === 'premium' && !canUsePremium ? undefined : t.fabricJson,
        })),
      });
    })
  );

  app.get(
    '/api/design/templates/:templateId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const tpl = await getDesignTemplateById(String(req.params.templateId || ''));
      if (!tpl || !tpl.isActive) {
        return res.status(404).json({ error: 'Template tidak ditemukan.' });
      }
      const entitlements = await resolveEffectiveDesignEntitlements(
        req.authUser!.id,
        req.authUser!.role === 'super_admin'
      );
      if (tpl.tier === 'premium' && !entitlements.effectivePackage.features.premiumTemplates) {
        return res.status(403).json({
          error: 'Upgrade ke IDEA Plus Asisten atau Plus Setting API untuk membuka template Premium.',
          code: 'PREMIUM_TEMPLATE_LOCKED',
        });
      }
      return res.json({ ok: true, template: tpl });
    })
  );

  // ============================================================
  // 4. Pinterest Explore (Official Search Link + Saved References — Zero Scraping)
  // ============================================================
  app.get(
    '/api/design/pinterest/search-link',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const q = String(req.query.q || '').trim().slice(0, 120);
      const category = String(req.query.category || '').trim().slice(0, 60);
      const combined = [q, category].filter(Boolean).join(' ').trim() || 'minimalist product poster design';
      const searchUrl = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(combined)}`;
      res.json({
        ok: true,
        query: combined,
        officialSearchUrl: searchUrl,
        embedNotice:
          'Gunakan tautan resmi atau embed Pinterest. Aset referensi hanya sebagai inspirasi dan tidak disalin/di-scrape otomatis.',
      });
    })
  );

  app.get(
    '/api/design/pinterest/curated',
    requireSignedIn,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const products = await listEcosystemProducts();
      const designProduct = products.find((p) => p.id === 'idea_design');
      const rawItems = Array.isArray(designProduct?.integrationConfig?.curatedPinterestItems)
        ? (designProduct!.integrationConfig!.curatedPinterestItems as Array<Record<string, unknown>>)
        : [];
      const items = rawItems
        .filter((item) => item && typeof item === 'object' && isOfficialPinterestUrl(String(item.url || '')))
        .slice(0, 24)
        .map((item, idx) => ({
          id: String(item.id || `cur_${idx + 1}`).trim().slice(0, 60),
          title: String(item.title || 'Inspirasi Pinterest').trim().slice(0, 120),
          url: String(item.url || '').trim(),
          category: String(item.category || 'Poster').trim().slice(0, 60),
          notes: String(item.notes || '').trim().slice(0, 240),
        }));
      res.json({ ok: true, items });
    })
  );

  // SSRF-safe official pin.it short-link redirect resolver (resolves HTTP Location headers only, zero scraping)
  app.post(
    '/api/design/pinterest/resolve',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const rawUrl = String((req.body as { url?: string } | undefined)?.url || '').trim();
      if (!isOfficialPinterestUrl(rawUrl)) {
        return res.status(400).json({
          error: 'Tautan wajib berasal dari domain resmi pinterest.com atau pin.it.',
          code: 'INVALID_PINTEREST_URL',
        });
      }

      const classifyPinterest = (candidate: string) => {
        try {
          const u = new URL(candidate);
          const cleanPath = u.pathname.replace(/\/+$/, '');
          const pinMatch = cleanPath.match(/^\/pin\/(\d{6,25})(?:\/|$)/);
          if (pinMatch) {
            const pinId = pinMatch[1];
            return {
              kind: 'pin' as const,
              pinId,
              resolvedUrl: `https://www.pinterest.com/pin/${pinId}/`,
              embedIframeUrl: `https://assets.pinterest.com/ext/embed.html?id=${encodeURIComponent(pinId)}`,
            };
          }
          const segments = cleanPath.split('/').filter(Boolean);
          const reserved = new Set([
            'pin', 'search', 'ideas', 'today', 'settings', 'business',
            'about', 'login', 'logout', 'password', 'resource', 'explore',
          ]);
          if (
            segments.length === 2 &&
            !reserved.has(segments[0].toLowerCase()) &&
            /^[a-zA-Z0-9._-]{1,64}$/.test(segments[0]) &&
            /^[a-zA-Z0-9._%-]{1,120}$/.test(segments[1])
          ) {
            return {
              kind: 'board' as const,
              pinId: null,
              resolvedUrl: `https://www.pinterest.com/${segments[0]}/${segments[1]}/`,
              embedIframeUrl: null,
            };
          }
          if (
            segments.length === 1 &&
            !reserved.has(segments[0].toLowerCase()) &&
            /^[a-zA-Z0-9._-]{1,64}$/.test(segments[0])
          ) {
            return {
              kind: 'user' as const,
              pinId: null,
              resolvedUrl: `https://www.pinterest.com/${segments[0]}/`,
              embedIframeUrl: null,
            };
          }
          return {
            kind: 'link' as const,
            pinId: null,
            resolvedUrl: u.toString(),
            embedIframeUrl: null,
          };
        } catch {
          return {
            kind: 'link' as const,
            pinId: null,
            resolvedUrl: candidate,
            embedIframeUrl: null,
          };
        }
      };

      let currentUrl = rawUrl;
      try {
        const parsedInitial = new URL(currentUrl);
        const host = parsedInitial.hostname.toLowerCase();
        // Follow up to 5 HTTP redirect hops strictly within pin.it / pinterest.com domains
        if (host === 'pin.it' || !/^\/pin\/\d{6,25}/.test(parsedInitial.pathname)) {
          for (let hop = 0; hop < 5; hop++) {
            if (!isOfficialPinterestUrl(currentUrl)) break;
            const resp = await fetch(currentUrl, {
              method: 'HEAD',
              redirect: 'manual',
              headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; IDEA-Design-EmbedResolver/1.0)',
              },
              signal: AbortSignal.timeout(4500),
            }).catch(() => null);

            if (!resp) break;
            const loc = resp.headers.get('location');
            if (!loc || resp.status < 300 || resp.status >= 400) {
              // Some shorteners reject HEAD and only redirect on GET
              if (hop === 0 && (resp.status === 405 || resp.status === 403)) {
                const getResp = await fetch(currentUrl, {
                  method: 'GET',
                  redirect: 'manual',
                  headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; IDEA-Design-EmbedResolver/1.0)',
                  },
                  signal: AbortSignal.timeout(4500),
                }).catch(() => null);
                const getLoc = getResp?.headers.get('location');
                if (getResp && getLoc && getResp.status >= 300 && getResp.status < 400) {
                  const nextUrl = new URL(getLoc, currentUrl).toString();
                  if (!isOfficialPinterestUrl(nextUrl)) break;
                  currentUrl = nextUrl;
                  if (classifyPinterest(currentUrl).kind === 'pin') break;
                  continue;
                }
              }
              break;
            }
            const nextUrl = new URL(loc, currentUrl).toString();
            if (!isOfficialPinterestUrl(nextUrl)) break;
            currentUrl = nextUrl;
            if (classifyPinterest(currentUrl).kind === 'pin') break;
          }
        }
      } catch {
        // Return original URL classification on network timeout
      }

      const info = classifyPinterest(currentUrl);
      return res.json({
        ok: true,
        originalUrl: rawUrl,
        ...info,
      });
    })
  );

  app.get(
    '/api/design/projects/:projectId/pinterest-refs',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const found = await getDesignProjectWithRevisions(String(req.params.projectId || ''));
      if (!found || found.project.ownerUserId !== req.authUser!.id) {
        return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      }
      return res.json({ ok: true, references: found.project.pinterestRefs });
    })
  );

  app.post(
    '/api/design/projects/:projectId/pinterest-refs',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const found = await getDesignProjectWithRevisions(String(req.params.projectId || ''));
      if (!found || found.project.ownerUserId !== req.authUser!.id) {
        return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      }
      const body = (req.body || {}) as {
        title?: string;
        url?: string;
        thumbnailUrl?: string;
        category?: string;
        notes?: string;
      };
      const url = String(body.url || '').trim();
      if (!isOfficialPinterestUrl(url)) {
        return res.status(400).json({
          error: 'Tautan referensi wajib menggunakan domain resmi Pinterest (https://www.pinterest.com/... atau https://pin.it/...).',
          code: 'INVALID_PINTEREST_URL',
        });
      }
      const thumb = body.thumbnailUrl ? String(body.thumbnailUrl).trim() : '';
      if (thumb && !isOfficialPinterestUrl(thumb)) {
        return res.status(400).json({
          error: 'Thumbnail referensi wajib berasal dari domain resmi Pinterest.',
        });
      }

      const ref: DesignPinterestReference = {
        id: `pin_${crypto.randomBytes(5).toString('hex')}`,
        title: String(body.title || 'Referensi Pinterest').trim().slice(0, 120),
        url,
        thumbnailUrl: thumb || undefined,
        category: body.category ? String(body.category).trim().slice(0, 60) : undefined,
        notes: body.notes ? String(body.notes).trim().slice(0, 300) : undefined,
        savedAt: Date.now(),
      };

      const saved = await upsertDesignProject(
        {
          ...found.project,
          pinterestRefs: [ref, ...found.project.pinterestRefs].slice(0, 50),
        },
        found.revisions
      );
      return res.status(201).json({ ok: true, reference: ref, references: saved.pinterestRefs });
    })
  );

  app.delete(
    '/api/design/projects/:projectId/pinterest-refs/:refId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const found = await getDesignProjectWithRevisions(String(req.params.projectId || ''));
      if (!found || found.project.ownerUserId !== req.authUser!.id) {
        return res.status(404).json({ error: 'Proyek desain tidak ditemukan.' });
      }
      const refId = String(req.params.refId || '');
      const nextRefs = found.project.pinterestRefs.filter((r) => r.id !== refId);
      await upsertDesignProject({ ...found.project, pinterestRefs: nextRefs }, found.revisions);
      return res.json({ ok: true, references: nextRefs });
    })
  );

  // ============================================================
  // 5. User BYO AI API Keys (Encrypted AES-256-GCM, Gated to IDEA Plus Setting API)
  // ============================================================
  app.get(
    '/api/design/ai-keys',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const entitlements = await resolveEffectiveDesignEntitlements(
        req.authUser!.id,
        req.authUser!.role === 'super_admin'
      );
      const keys = await listUserAiKeysInternal(req.authUser!.id);
      res.json({
        ok: true,
        byoApiEnabled: entitlements.effectivePackage.features.byoApiEnabled,
        keys: keys.map(stripEncryptedField),
      });
    })
  );

  app.post(
    '/api/design/ai-keys',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const entitlements = await resolveEffectiveDesignEntitlements(
        user.id,
        user.role === 'super_admin'
      );
      if (!entitlements.effectivePackage.features.byoApiEnabled) {
        return res.status(403).json({
          error: 'Pengaturan AI API milik sendiri hanya tersedia pada paket IDEA Plus Setting API.',
          code: 'BYO_API_UPGRADE_REQUIRED',
        });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const providerType = String(body.providerType || 'gemini') as AiProviderType;
      if (!['gemini', 'openai', 'anthropic', 'openrouter', 'custom'].includes(providerType)) {
        return res.status(400).json({ error: 'Provider AI tidak valid.' });
      }
      const apiKey = String(body.apiKey || '').trim();
      const model = String(body.model || '').trim();
      if (!apiKey || !model) {
        return res.status(400).json({ error: 'apiKey dan model wajib diisi.' });
      }

      let baseUrl: string;
      try {
        baseUrl = resolveProviderBaseUrl(providerType, String(body.baseUrl || ''));
      } catch (err) {
        return res.status(400).json({ error: err instanceof Error ? err.message : 'Base URL tidak valid.' });
      }

      const now = Date.now();
      const record: UserDesignAiKeyRecord = {
        id: `ukey_${crypto.randomBytes(6).toString('hex')}`,
        userId: user.id,
        providerType,
        label: String(body.label || `${providerType.toUpperCase()} Key`).trim().slice(0, 80),
        baseUrl,
        model: model.slice(0, 100),
        enabled: false, // Validated via /test before enabling (Section 13)
        maskedApiKey: maskVaultSecret(apiKey),
        encryptedApiKey: encryptVaultSecret(apiKey),
        lastTestStatus: 'untested',
        lastTestedAt: null,
        lastError: '',
        requestsUsed: 0,
        createdAt: now,
        updatedAt: now,
      };

      const saved = await upsertUserAiKeyInternal(record);
      return res.status(201).json({
        ok: true,
        key: stripEncryptedField(saved),
      });
    })
  );

  app.post(
    '/api/design/ai-keys/:keyId/test',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const keys = await listUserAiKeysInternal(user.id);
      const found = keys.find((k) => k.id === String(req.params.keyId || ''));
      if (!found || !found.encryptedApiKey) {
        return res.status(404).json({ error: 'API key tidak ditemukan.' });
      }

      const rawKey = decryptVaultSecret(found.encryptedApiKey);
      const result = await testAiProviderConnection({
        providerType: found.providerType,
        baseUrl: found.baseUrl,
        apiKey: rawKey,
        model: found.model,
      });

      const updated = await upsertUserAiKeyInternal({
        ...found,
        enabled: result.ok ? true : false,
        lastTestStatus: result.ok ? 'ok' : 'failed',
        lastTestedAt: Date.now(),
        lastError: result.ok ? '' : result.message,
      });

      return res.status(result.ok ? 200 : 400).json({
        ok: result.ok,
        message: result.message,
        modelsCount: result.modelsCount,
        key: stripEncryptedField(updated),
      });
    })
  );

  app.patch(
    '/api/design/ai-keys/:keyId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const keys = await listUserAiKeysInternal(user.id);
      const found = keys.find((k) => k.id === String(req.params.keyId || ''));
      if (!found) {
        return res.status(404).json({ error: 'API key tidak ditemukan.' });
      }
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.enabled === true && found.lastTestStatus !== 'ok') {
        return res.status(400).json({
          error: 'Uji koneksi (Test Connection) terlebih dahulu sebelum mengaktifkan API key.',
          code: 'KEY_TEST_REQUIRED',
        });
      }
      const next: UserDesignAiKeyRecord = {
        ...found,
        ...(typeof body.label === 'string' && body.label.trim() ? { label: body.label.trim().slice(0, 80) } : {}),
        ...(typeof body.model === 'string' && body.model.trim() ? { model: body.model.trim().slice(0, 100) } : {}),
        ...(typeof body.enabled === 'boolean' ? { enabled: body.enabled } : {}),
      };
      const saved = await upsertUserAiKeyInternal(next);
      return res.json({ ok: true, key: stripEncryptedField(saved) });
    })
  );

  app.delete(
    '/api/design/ai-keys/:keyId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const ok = await deleteUserAiKey(req.authUser!.id, String(req.params.keyId || ''));
      if (!ok) return res.status(404).json({ error: 'API key tidak ditemukan.' });
      return res.json({ ok: true });
    })
  );

  // ============================================================
  // 6. AI Creative Execution Proxy (Uses User Encrypted BYO Key or Platform Provider)
  // ============================================================
  app.post(
    '/api/design/ai/execute',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const entitlements = await resolveEffectiveDesignEntitlements(
        user.id,
        user.role === 'super_admin'
      );
      const body = (req.body || {}) as {
        action?: DesignAiActionType;
        prompt?: string;
        keyId?: string;
        context?: Record<string, unknown>;
      };
      const action = body.action || 'assistant_copy';
      const validActions: DesignAiActionType[] = [
        'generate_image',
        'generate_background',
        'edit_image',
        'enhance_image',
        'image_variations',
        'assistant_copy',
      ];
      if (!validActions.includes(action)) {
        return res.status(400).json({ error: 'Jenis aksi AI tidak valid.' });
      }

      const features = entitlements.effectivePackage.features;
      const needsByoAi = action !== 'assistant_copy';
      if (needsByoAi && !features.byoApiEnabled) {
        return res.status(403).json({
          error: 'Fitur Generative AI gambar membutuhkan paket IDEA Plus Setting API.',
          code: 'AI_FEATURE_UPGRADE_REQUIRED',
        });
      }
      if (!needsByoAi && !features.conversationalAssistant) {
        return res.status(403).json({
          error: 'Fitur Conversational Assistant membutuhkan paket IDEA Plus Asisten atau lebih tinggi.',
          code: 'ASSISTANT_UPGRADE_REQUIRED',
        });
      }

      // Prefer user's active BYO key first, fallback to enabled platform provider for assistant_copy
      const userKeys = await listUserAiKeysInternal(user.id);
      const chosenUserKey = body.keyId
        ? userKeys.find((k) => k.id === body.keyId && k.enabled && k.encryptedApiKey)
        : userKeys.find((k) => k.enabled && k.encryptedApiKey);

      if (chosenUserKey && chosenUserKey.encryptedApiKey) {
        const rawKey = decryptVaultSecret(chosenUserKey.encryptedApiKey);
        const result = await executeDesignAiAction({
          providerType: chosenUserKey.providerType,
          baseUrl: chosenUserKey.baseUrl,
          apiKey: rawKey,
          model: chosenUserKey.model,
          action,
          prompt: String(body.prompt || ''),
          context: body.context,
        });
        if (result.ok) {
          await upsertUserAiKeyInternal({
            ...chosenUserKey,
            requestsUsed: chosenUserKey.requestsUsed + 1,
          });
        }
        return res.status(result.ok ? 200 : 502).json(result);
      }

      if (!needsByoAi) {
        const platformProviders = await listAiProvidersInternal();
        const activePlatform = platformProviders.find((p) => p.enabled && p.encryptedApiKey);
        if (activePlatform && activePlatform.encryptedApiKey) {
          const rawKey = decryptVaultSecret(activePlatform.encryptedApiKey);
          const result = await executeDesignAiAction({
            providerType: activePlatform.providerType,
            baseUrl: activePlatform.baseUrl,
            apiKey: rawKey,
            model: activePlatform.defaultModel,
            action,
            prompt: String(body.prompt || ''),
            context: body.context,
          });
          return res.status(result.ok ? 200 : 502).json(result);
        }
      }

      return res.status(400).json({
        error: needsByoAi
          ? 'Belum ada API key AI aktif. Tambahkan dan uji koneksi API key Anda di Pengaturan AI.'
          : 'Belum ada provider AI aktif. Assistant lokal tetap bisa menjalankan perintah editor tanpa Generative AI.',
        code: 'NO_ACTIVE_AI_KEY',
      });
    })
  );

  // ============================================================
  // 7. Design Assets (Magic-Byte Validated WebP/PNG/JPEG + Quota Enforced)
  // ============================================================
  app.get(
    '/api/design/assets',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const [assets, entitlements, usedBytes] = await Promise.all([
        listDesignAssets(req.authUser!.id),
        resolveEffectiveDesignEntitlements(req.authUser!.id, req.authUser!.role === 'super_admin'),
        getUserDesignStorageBytes(req.authUser!.id),
      ]);
      res.json({
        ok: true,
        storageUsedBytes: usedBytes,
        storageLimitBytes: entitlements.effectivePackage.storageLimitMb * 1024 * 1024,
        assets: assets.map((a) => ({
          ...a,
          url: `/api/design/assets/${a.id}/file`,
        })),
      });
    })
  );

  app.post(
    '/api/design/assets',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const entitlements = await resolveEffectiveDesignEntitlements(
        user.id,
        user.role === 'super_admin'
      );
      if (!entitlements.enabled) {
        return res.status(403).json({
          error: 'Langganan IDEA Design aktif diperlukan untuk mengunggah aset.',
          code: 'DESIGN_SUBSCRIPTION_REQUIRED',
        });
      }

      const body = (req.body || {}) as {
        dataUrl?: string;
        base64?: string;
        filename?: string;
        projectId?: string;
      };
      const rawData = String(body.dataUrl || body.base64 || '').trim();
      if (!rawData) {
        return res.status(400).json({ error: 'Data gambar (dataUrl atau base64) wajib dikirim.' });
      }
      const cleanB64 = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1) : rawData;
      const buffer = Buffer.from(cleanB64, 'base64');
      if (buffer.byteLength === 0 || buffer.byteLength > MAX_DESIGN_ASSET_BYTES) {
        return res.status(400).json({
          error: 'Ukuran file tidak valid atau melebihi batas maksimal 10 MB.',
        });
      }

      const detectedMime = detectImageMimeFromMagicBytes(buffer);
      if (!detectedMime) {
        return res.status(400).json({
          error: 'Format gambar tidak didukung. Hanya menerima WebP, PNG, atau JPEG asli.',
          code: 'UNSUPPORTED_IMAGE_FORMAT',
        });
      }

      const usedBytes = await getUserDesignStorageBytes(user.id);
      const limitBytes = entitlements.effectivePackage.storageLimitMb * 1024 * 1024;
      if (usedBytes + buffer.byteLength > limitBytes) {
        return res.status(413).json({
          error: `Kapasitas storage paket ${entitlements.effectivePackage.name} (${entitlements.effectivePackage.storageLimitMb} MB) tidak mencukupi.`,
          code: 'STORAGE_QUOTA_EXCEEDED',
        });
      }

      const saved = await saveDesignAsset({
        ownerUserId: user.id,
        projectId: body.projectId ? String(body.projectId) : null,
        originalName: String(body.filename || 'asset.webp'),
        buffer,
        mimeType: detectedMime,
      });

      return res.status(201).json({
        ok: true,
        asset: {
          ...saved,
          url: `/api/design/assets/${saved.id}/file`,
        },
      });
    })
  );

  app.get(
    '/api/design/assets/:assetId/file',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const result = await readDesignAssetBinary(String(req.params.assetId || ''));
      if (!result) {
        return res.status(404).json({ error: 'Aset tidak ditemukan.' });
      }
      if (
        result.meta.ownerUserId !== req.authUser!.id &&
        req.authUser!.role !== 'super_admin'
      ) {
        return res.status(403).json({ error: 'Anda tidak memiliki akses ke aset ini.' });
      }
      res.setHeader('Content-Type', result.meta.mimeType);
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(result.buffer);
    })
  );

  app.delete(
    '/api/design/assets/:assetId',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const ok = await deleteDesignAsset(String(req.params.assetId || ''), req.authUser!.id);
      if (!ok) return res.status(404).json({ error: 'Aset tidak ditemukan.' });
      return res.json({ ok: true });
    })
  );

  // ============================================================
  // 8. Hybrid Remove Background Contract (Local Alpha + Cloud Option)
  // ============================================================
  app.post(
    '/api/design/remove-background',
    requireSignedIn,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const user = req.authUser!;
      const entitlements = await resolveEffectiveDesignEntitlements(
        user.id,
        user.role === 'super_admin'
      );
      if (!entitlements.enabled) {
        return res.status(403).json({
          error: 'Langganan aktif diperlukan untuk menggunakan Remove Background.',
          code: 'DESIGN_SUBSCRIPTION_REQUIRED',
        });
      }
      const mode = (req.body as { mode?: 'local' | 'cloud' })?.mode === 'cloud' ? 'cloud' : 'local';
      if (mode === 'cloud' && !entitlements.effectivePackage.features.cloudRemoveBg) {
        return res.status(403).json({
          error: 'Cloud Remove Background tersedia pada paket IDEA Plus Setting API. Gunakan mode lokal di perangkat Anda.',
          code: 'CLOUD_REMOVE_BG_UPGRADE_REQUIRED',
        });
      }
      return res.json({
        ok: true,
        mode,
        outputFormat: 'image/png',
        alphaTransparencyRequired: true,
        supportsLocalFallback: true,
        message:
          mode === 'cloud'
            ? 'Gunakan provider AI/cloud terhubung atau fallback lokal dengan kanal alpha PNG transparan asli.'
            : 'Jalankan penghapusan latar secara lokal di browser dengan output PNG alpha transparan (tanpa pola checkerboard).',
      });
    })
  );
}
