import crypto from 'node:crypto';
import type { Express, NextFunction, Response } from 'express';
import {
  listProjectEntries,
  listUsers,
  type StoredUserRecord,
} from '../../db/repository.ts';
import type {
  AiProviderType,
  DesignTemplateRecord,
  EcosystemAiProviderRecord,
  EcosystemPackageRecord,
  EcosystemPaymentRecord,
  EcosystemProductId,
  EcosystemSubscriptionRecord,
  EcosystemSubscriptionStatus,
} from '../../types/ecosystem.ts';
import { asyncHandler, type RequestWithContext } from '../errors.ts';
import { resolveProviderBaseUrl, testAiProviderConnection } from './aiProviderClient.ts';
import { decryptVaultSecret, encryptVaultSecret, maskVaultSecret } from './cryptoVault.ts';
import {
  BASIC_DESIGN_FEATURES,
  deleteAiProvider,
  deleteDesignAsset,
  deleteDesignTemplate,
  deleteEcosystemPackage,
  getDesignTemplateById,
  getEcosystemPackageById,
  getEcosystemSettings,
  listAiProvidersInternal,
  listDesignAssets,
  listDesignProjects,
  listDesignTemplates,
  listEcosystemAuditLogs,
  listEcosystemPackages,
  listEcosystemPayments,
  listEcosystemProducts,
  listEcosystemSubscriptions,
  listUserAiKeysInternal,
  recordEcosystemAuditLog,
  saveEcosystemSettings,
  stripEncryptedField,
  updateEcosystemProduct,
  upsertAiProviderInternal,
  upsertDesignTemplate,
  upsertEcosystemPackage,
  upsertEcosystemPayment,
  upsertEcosystemSubscription,
} from './ecosystemRepository.ts';

export interface EcosystemAuthRequest extends RequestWithContext {
  authUser?: StoredUserRecord | null;
  authToken?: string | null;
  authSource?: 'cookie' | 'bearer' | null;
}

export interface ControlCenterRouteDeps {
  getClientIp: (req: EcosystemAuthRequest) => string;
}

function requireEcosystemAdmin(req: EcosystemAuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({
      error: 'Sesi login diperlukan untuk mengakses IDEA Control Center.',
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
  if (req.authUser.role !== 'super_admin') {
    res.status(403).json({
      error: 'Akses IDEA Control Center khusus Administrator Ekosistem (Super Admin).',
      code: 'CONTROL_CENTER_FORBIDDEN',
    });
    return;
  }
  next();
}

function sanitizeSafeUrl(raw: unknown): string {
  const value = String(raw || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // reject non-http(s) URLs such as javascript:
  }
  return '';
}

export function registerControlCenterRoutes(app: Express, deps: ControlCenterRouteDeps): void {
  const adminPrefix = '/api/ecosystem/admin';

  // 6.1 Dashboard
  app.get(
    `${adminPrefix}/dashboard`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const [users, studioProjects, products, subscriptions, payments, designProjects, auditLogs] =
        await Promise.all([
          listUsers(),
          listProjectEntries(),
          listEcosystemProducts(),
          listEcosystemSubscriptions(),
          listEcosystemPayments(),
          listDesignProjects(),
          listEcosystemAuditLogs(20),
        ]);

      const now = Date.now();
      const activeSubscriptions = subscriptions.filter(
        (s) => (s.status === 'active' || s.status === 'trial') && s.expiresAt >= now
      );
      const paidPayments = payments.filter((p) => p.status === 'paid');
      const totalRevenueIdr = paidPayments.reduce((sum, p) => sum + p.amountIdr, 0);
      const pendingRevenueIdr = payments
        .filter((p) => p.status === 'pending')
        .reduce((sum, p) => sum + p.amountIdr, 0);

      res.json({
        ok: true,
        summary: {
          totalUsers: users.length,
          activeUsers: users.filter((u) => u.isActive).length,
          activeSubscriptions: activeSubscriptions.length,
          totalRevenueIdr,
          pendingRevenueIdr,
          activeProducts: products.filter((p) => p.status === 'active').length,
        },
        productOverview: [
          {
            productId: 'idea_studio',
            name: products.find((p) => p.id === 'idea_studio')?.name || 'IDEA Studio',
            status: products.find((p) => p.id === 'idea_studio')?.status || 'active',
            totalProjects: studioProjects.length,
            publishedSites: studioProjects.filter((p) => p.record.project.publishing?.isPublished)
              .length,
            roleSystemMode: 'independent_existing_saas',
          },
          {
            productId: 'idea_design',
            name: products.find((p) => p.id === 'idea_design')?.name || 'IDEA Design',
            status: products.find((p) => p.id === 'idea_design')?.status || 'active',
            totalProjects: designProjects.length,
            activeSubscriptions: activeSubscriptions.filter((s) => s.productId === 'idea_design')
              .length,
          },
        ],
        transactionSummary: {
          totalCount: payments.length,
          paidCount: paidPayments.length,
          pendingCount: payments.filter((p) => p.status === 'pending').length,
          reconciledCount: payments.filter((p) => p.reconciled).length,
          recentPayments: payments.slice(0, 8),
        },
        recentActivities: auditLogs.slice(0, 12),
      });
    })
  );

  // 6.4 Product Management
  app.get(
    `${adminPrefix}/products`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const [products, packages] = await Promise.all([
        listEcosystemProducts(),
        listEcosystemPackages(),
      ]);
      res.json({
        ok: true,
        products: products.map((p) => ({
          ...p,
          packagesCount: packages.filter((pkg) => pkg.productId === p.id).length,
        })),
      });
    })
  );

  app.patch(
    `${adminPrefix}/products/:productId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const productId = String(req.params.productId || '') as EcosystemProductId;
      if (productId !== 'idea_studio' && productId !== 'idea_design') {
        return res.status(400).json({ error: 'Product ID tidak valid (idea_studio atau idea_design).' });
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const status =
        body.status === 'active' || body.status === 'maintenance' || body.status === 'disabled'
          ? body.status
          : undefined;

      const updated = await updateEcosystemProduct(productId, {
        ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim().slice(0, 80) } : {}),
        ...(typeof body.tagline === 'string' ? { tagline: body.tagline.trim().slice(0, 140) } : {}),
        ...(typeof body.description === 'string' ? { description: body.description.trim().slice(0, 500) } : {}),
        ...(typeof body.logoUrl === 'string' ? { logoUrl: sanitizeSafeUrl(body.logoUrl) } : {}),
        ...(typeof body.frontendUrl === 'string' ? { frontendUrl: sanitizeSafeUrl(body.frontendUrl) } : {}),
        ...(status ? { status } : {}),
        ...(Array.isArray(body.modules)
          ? { modules: body.modules.map((m) => String(m).trim()).filter(Boolean).slice(0, 30) }
          : {}),
        ...(body.integrationConfig && typeof body.integrationConfig === 'object'
          ? { integrationConfig: body.integrationConfig as Record<string, unknown> }
          : {}),
      });

      if (!updated) {
        return res.status(404).json({ error: 'Produk tidak ditemukan.' });
      }

      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'product.update',
        targetType: 'product',
        targetId: productId,
        summary: `Memperbarui konfigurasi produk ${updated.name}`,
        changes: { status: updated.status, frontendUrl: updated.frontendUrl },
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, product: updated });
    })
  );

  // 6.3 User Management (READ-ONLY terhadap role & permission IDEA Studio!)
  app.get(
    `${adminPrefix}/users`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const [users, subscriptions, payments, studioProjects, designProjects] = await Promise.all([
        listUsers(),
        listEcosystemSubscriptions(),
        listEcosystemPayments(),
        listProjectEntries(),
        listDesignProjects(),
      ]);

      const list = users.map((u) => {
        const userSubs = subscriptions.filter((s) => s.userId === u.id);
        const activeDesignSub = userSubs.find((s) => s.productId === 'idea_design') ?? null;
        const userPayments = payments.filter((p) => p.userId === u.id);
        const userDesignCount = designProjects.filter((p) => p.ownerUserId === u.id).length;
        const userStudioCount = studioProjects.filter(
          (p) => p.ownerUserId === u.id || (Array.isArray(u.unitScope) && u.unitScope.includes(p.record.id))
        ).length;

        const productsUsed: EcosystemProductId[] = [];
        if (userStudioCount > 0 || u.role === 'super_admin' || u.permissions?.editor) {
          productsUsed.push('idea_studio');
        }
        if (activeDesignSub || userDesignCount > 0) {
          productsUsed.push('idea_design');
        }

        return {
          id: u.id,
          name: u.name,
          email: u.email,
          isActive: u.isActive,
          ideaStudioRoleReadOnly: u.role,
          ideaStudioPlanTierReadOnly: u.planTier ?? 'free',
          productsUsed,
          activeDesignSubscription: activeDesignSub,
          designProjectCount: userDesignCount,
          studioProjectCount: userStudioCount,
          paymentCount: userPayments.length,
          totalPaidIdr: userPayments
            .filter((p) => p.status === 'paid')
            .reduce((sum, p) => sum + p.amountIdr, 0),
          createdAt: u.createdAt,
          lastLoginAt: u.lastLoginAt ?? null,
        };
      });

      res.json({
        ok: true,
        note: 'Role dan hak akses IDEA Studio ditampilkan read-only dan tidak diubah melalui Control Center.',
        users: list,
      });
    })
  );

  app.get(
    `${adminPrefix}/users/:userId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const userId = String(req.params.userId || '').trim();
      const [users, subscriptions, payments, designProjects, assets, auditLogs] = await Promise.all([
        listUsers(),
        listEcosystemSubscriptions({ userId }),
        listEcosystemPayments({ userId }),
        listDesignProjects(userId),
        listDesignAssets(userId),
        listEcosystemAuditLogs(100),
      ]);

      const user = users.find((u) => u.id === userId);
      if (!user) {
        return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      }

      return res.json({
        ok: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          isActive: user.isActive,
          ideaStudioRoleReadOnly: user.role,
          ideaStudioPlanTierReadOnly: user.planTier ?? 'free',
          ideaStudioMaxSitesReadOnly: user.maxSites ?? 3,
          createdAt: user.createdAt,
          lastLoginAt: user.lastLoginAt ?? null,
        },
        subscriptions,
        payments,
        designProjectsCount: designProjects.length,
        designStorageBytes: assets.reduce((sum, a) => sum + a.sizeBytes, 0),
        recentActivities: auditLogs.filter(
          (a) => a.actorUserId === userId || a.targetId === userId
        ).slice(0, 20),
      });
    })
  );

  // 6.5 Package Management
  app.get(
    `${adminPrefix}/packages`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const productFilter = req.query.productId;
      const productId =
        productFilter === 'idea_design' || productFilter === 'idea_studio'
          ? productFilter
          : undefined;
      const packages = await listEcosystemPackages(productId);
      res.json({ ok: true, packages });
    })
  );

  app.post(
    `${adminPrefix}/packages`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const productId: EcosystemProductId =
        body.productId === 'idea_studio' ? 'idea_studio' : 'idea_design';
      const name = String(body.name || '').trim();
      const code = String(body.code || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_');
      if (!name || !code) {
        return res.status(400).json({ error: 'Nama paket dan kode paket wajib diisi.' });
      }
      const existing = await getEcosystemPackageById(code);
      if (existing) {
        return res.status(409).json({ error: `Kode paket "${code}" sudah digunakan.` });
      }

      const pkg: EcosystemPackageRecord = {
        id: `pkg_${crypto.randomBytes(6).toString('hex')}`,
        productId,
        code,
        name: name.slice(0, 80),
        description: String(body.description || '').trim().slice(0, 400),
        priceIdr: Math.max(0, Math.round(Number(body.priceIdr ?? 0))),
        durationDays: Math.max(1, Math.min(3650, Math.round(Number(body.durationDays ?? 90)))),
        durationLabel: String(body.durationLabel || '3 bulan').trim().slice(0, 40),
        features: {
          ...BASIC_DESIGN_FEATURES,
          ...(body.features && typeof body.features === 'object' ? body.features : {}),
        },
        featureLabels: Array.isArray(body.featureLabels)
          ? body.featureLabels.map((l) => String(l).trim()).filter(Boolean).slice(0, 25)
          : [],
        maxProjects: Math.max(1, Math.round(Number(body.maxProjects ?? 50))),
        storageLimitMb: Math.max(10, Math.round(Number(body.storageLimitMb ?? 500))),
        aiMonthlyQuota: Math.max(0, Math.round(Number(body.aiMonthlyQuota ?? 0))),
        trialDays: Math.max(0, Math.min(90, Math.round(Number(body.trialDays ?? 0)))),
        isActive: body.isActive !== false,
        sortOrder: Math.max(1, Math.round(Number(body.sortOrder ?? 10))),
        updatedAt: Date.now(),
      };

      const saved = await upsertEcosystemPackage(pkg);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'package.create',
        targetType: 'package',
        targetId: saved.id,
        summary: `Membuat paket ${saved.name} (${saved.productId})`,
        changes: { code: saved.code, priceIdr: saved.priceIdr, durationDays: saved.durationDays },
        ipAddress: deps.getClientIp(req),
      });

      return res.status(201).json({ ok: true, package: saved });
    })
  );

  app.patch(
    `${adminPrefix}/packages/:packageId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const existing = await getEcosystemPackageById(String(req.params.packageId || ''));
      if (!existing) {
        return res.status(404).json({ error: 'Paket tidak ditemukan.' });
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const next: EcosystemPackageRecord = {
        ...existing,
        ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim().slice(0, 80) } : {}),
        ...(typeof body.description === 'string' ? { description: body.description.trim().slice(0, 400) } : {}),
        ...(typeof body.priceIdr === 'number' && Number.isFinite(body.priceIdr)
          ? { priceIdr: Math.max(0, Math.round(body.priceIdr)) }
          : {}),
        ...(typeof body.durationDays === 'number' && Number.isFinite(body.durationDays)
          ? { durationDays: Math.max(1, Math.min(3650, Math.round(body.durationDays))) }
          : {}),
        ...(typeof body.durationLabel === 'string' && body.durationLabel.trim()
          ? { durationLabel: body.durationLabel.trim().slice(0, 40) }
          : {}),
        ...(body.features && typeof body.features === 'object'
          ? { features: { ...existing.features, ...(body.features as Partial<typeof existing.features>) } }
          : {}),
        ...(Array.isArray(body.featureLabels)
          ? { featureLabels: body.featureLabels.map((l) => String(l).trim()).filter(Boolean).slice(0, 25) }
          : {}),
        ...(typeof body.maxProjects === 'number' && Number.isFinite(body.maxProjects)
          ? { maxProjects: Math.max(1, Math.round(body.maxProjects)) }
          : {}),
        ...(typeof body.storageLimitMb === 'number' && Number.isFinite(body.storageLimitMb)
          ? { storageLimitMb: Math.max(10, Math.round(body.storageLimitMb)) }
          : {}),
        ...(typeof body.aiMonthlyQuota === 'number' && Number.isFinite(body.aiMonthlyQuota)
          ? { aiMonthlyQuota: Math.max(0, Math.round(body.aiMonthlyQuota)) }
          : {}),
        ...(typeof body.trialDays === 'number' && Number.isFinite(body.trialDays)
          ? { trialDays: Math.max(0, Math.min(90, Math.round(body.trialDays))) }
          : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
        ...(typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder)
          ? { sortOrder: Math.max(1, Math.round(body.sortOrder)) }
          : {}),
      };

      const saved = await upsertEcosystemPackage(next);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'package.update',
        targetType: 'package',
        targetId: saved.id,
        summary: `Memperbarui paket ${saved.name}`,
        changes: {
          priceIdr: saved.priceIdr,
          durationDays: saved.durationDays,
          isActive: saved.isActive,
          storageLimitMb: saved.storageLimitMb,
        },
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, package: saved });
    })
  );

  app.delete(
    `${adminPrefix}/packages/:packageId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const targetId = String(req.params.packageId || '');
      const deleted = await deleteEcosystemPackage(targetId);
      if (!deleted) {
        return res.status(404).json({ error: 'Paket tidak ditemukan.' });
      }
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'package.delete',
        targetType: 'package',
        targetId,
        summary: `Menghapus paket ${targetId}`,
        ipAddress: deps.getClientIp(req),
      });
      return res.json({ ok: true });
    })
  );

  // 6.6 Subscription Management
  app.get(
    `${adminPrefix}/subscriptions`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const productId =
        req.query.productId === 'idea_design' || req.query.productId === 'idea_studio'
          ? req.query.productId
          : undefined;
      const userId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
      const subscriptions = await listEcosystemSubscriptions({
        userId,
        productId,
        status: status as EcosystemSubscriptionStatus | undefined,
      });
      res.json({ ok: true, subscriptions });
    })
  );

  app.post(
    `${adminPrefix}/subscriptions`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const userId = String(body.userId || '').trim();
      const packageIdOrCode = String(body.packageId || body.packageCode || '').trim();
      if (!userId || !packageIdOrCode) {
        return res.status(400).json({ error: 'userId dan packageId wajib diisi.' });
      }
      const users = await listUsers();
      const targetUser = users.find((u) => u.id === userId);
      if (!targetUser) {
        return res.status(404).json({ error: 'Pengguna target tidak ditemukan.' });
      }
      const pkg = await getEcosystemPackageById(packageIdOrCode);
      if (!pkg) {
        return res.status(404).json({ error: 'Paket langganan tidak ditemukan.' });
      }

      const now = Date.now();
      const status: EcosystemSubscriptionStatus =
        body.status === 'pending' ||
        body.status === 'expired' ||
        body.status === 'suspended' ||
        body.status === 'cancelled' ||
        body.status === 'trial'
          ? body.status
          : 'active';

      const durationDays =
        status === 'trial'
          ? Math.max(1, pkg.trialDays || 7)
          : Math.max(1, Math.round(Number(body.durationDays ?? pkg.durationDays)));
      const startsAt = typeof body.startsAt === 'number' ? body.startsAt : now;
      const expiresAt =
        typeof body.expiresAt === 'number'
          ? body.expiresAt
          : startsAt + durationDays * 24 * 60 * 60 * 1000;
      const graceDays = Number(body.graceDays ?? 0);
      const graceEndsAt =
        Number.isFinite(graceDays) && graceDays > 0
          ? expiresAt + Math.round(graceDays) * 24 * 60 * 60 * 1000
          : null;

      const sub: EcosystemSubscriptionRecord = {
        id: `sub_${crypto.randomBytes(6).toString('hex')}`,
        userId,
        productId: pkg.productId,
        packageId: pkg.id,
        packageCode: pkg.code,
        packageName: pkg.name,
        status,
        startsAt,
        expiresAt,
        graceEndsAt,
        customAccess:
          body.customAccess && typeof body.customAccess === 'object'
            ? (body.customAccess as Partial<EcosystemPackageRecord['features']>)
            : null,
        customStorageLimitMb:
          typeof body.customStorageLimitMb === 'number' && body.customStorageLimitMb > 0
            ? Math.round(body.customStorageLimitMb)
            : null,
        notes: String(body.notes || '').trim().slice(0, 300),
        createdAt: now,
        updatedAt: now,
      };

      const saved = await upsertEcosystemSubscription(sub);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'subscription.create',
        targetType: 'subscription',
        targetId: saved.id,
        summary: `Menetapkan paket ${pkg.name} (${status}) untuk ${targetUser.email}`,
        changes: { userId, packageCode: pkg.code, status, expiresAt },
        ipAddress: deps.getClientIp(req),
      });

      return res.status(201).json({ ok: true, subscription: saved });
    })
  );

  app.patch(
    `${adminPrefix}/subscriptions/:subscriptionId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const subId = String(req.params.subscriptionId || '');
      const all = await listEcosystemSubscriptions();
      const existing = all.find((s) => s.id === subId);
      if (!existing) {
        return res.status(404).json({ error: 'Subscription tidak ditemukan.' });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const action = String(body.action || '').trim();
      let next: EcosystemSubscriptionRecord = { ...existing };
      const now = Date.now();

      if (typeof body.packageId === 'string' && body.packageId.trim()) {
        const pkg = await getEcosystemPackageById(body.packageId.trim());
        if (!pkg) return res.status(404).json({ error: 'Paket tujuan upgrade/downgrade tidak ditemukan.' });
        next.packageId = pkg.id;
        next.packageCode = pkg.code;
        next.packageName = pkg.name;
      }

      if (action === 'renew') {
        const extendDays = Math.max(1, Math.round(Number(body.extendDays ?? 90)));
        const base = Math.max(now, next.expiresAt);
        next.expiresAt = base + extendDays * 24 * 60 * 60 * 1000;
        next.status = 'active';
      } else if (action === 'activate') {
        next.status = 'active';
      } else if (action === 'suspend') {
        next.status = 'suspended';
      } else if (action === 'cancel') {
        next.status = 'cancelled';
      }

      if (
        body.status === 'active' ||
        body.status === 'pending' ||
        body.status === 'expired' ||
        body.status === 'suspended' ||
        body.status === 'cancelled' ||
        body.status === 'trial'
      ) {
        next.status = body.status;
      }

      if (typeof body.expiresAt === 'number' && Number.isFinite(body.expiresAt)) {
        next.expiresAt = Math.round(body.expiresAt);
      }
      if (typeof body.graceDays === 'number' && Number.isFinite(body.graceDays)) {
        next.graceEndsAt =
          body.graceDays > 0
            ? next.expiresAt + Math.round(body.graceDays) * 24 * 60 * 60 * 1000
            : null;
      }
      if (body.customAccess !== undefined) {
        next.customAccess =
          body.customAccess && typeof body.customAccess === 'object'
            ? (body.customAccess as Partial<EcosystemPackageRecord['features']>)
            : null;
      }
      if (body.customStorageLimitMb !== undefined) {
        next.customStorageLimitMb =
          typeof body.customStorageLimitMb === 'number' && body.customStorageLimitMb > 0
            ? Math.round(body.customStorageLimitMb)
            : null;
      }
      if (typeof body.notes === 'string') {
        next.notes = body.notes.trim().slice(0, 300);
      }

      const saved = await upsertEcosystemSubscription(next);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: `subscription.${action || 'update'}`,
        targetType: 'subscription',
        targetId: saved.id,
        summary: `Memperbarui subscription ${saved.packageName} -> ${saved.status}`,
        changes: { status: saved.status, packageCode: saved.packageCode, expiresAt: saved.expiresAt },
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, subscription: saved });
    })
  );

  // 6.7 Payment Management
  app.get(
    `${adminPrefix}/payments`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const payments = await listEcosystemPayments({
        status: status as EcosystemPaymentRecord['status'] | undefined,
      });
      res.json({ ok: true, payments });
    })
  );

  app.post(
    `${adminPrefix}/payments`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const userId = String(body.userId || '').trim();
      const packageId = String(body.packageId || '').trim();
      const users = await listUsers();
      const user = users.find((u) => u.id === userId);
      const pkg = await getEcosystemPackageById(packageId);
      if (!user || !pkg) {
        return res.status(400).json({ error: 'userId dan packageId valid wajib diisi.' });
      }
      const now = Date.now();
      const invoiceCode = `INV-${new Date(now).toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;

      const payment: EcosystemPaymentRecord = {
        id: `pay_${crypto.randomBytes(6).toString('hex')}`,
        invoiceCode,
        userId: user.id,
        userEmail: user.email,
        userName: user.name,
        productId: pkg.productId,
        packageId: pkg.id,
        packageName: pkg.name,
        subscriptionId: typeof body.subscriptionId === 'string' ? body.subscriptionId : null,
        amountIdr:
          typeof body.amountIdr === 'number' && Number.isFinite(body.amountIdr)
            ? Math.max(0, Math.round(body.amountIdr))
            : pkg.priceIdr,
        currency: 'IDR',
        paymentMethod: String(body.paymentMethod || 'bank_transfer').trim().slice(0, 60),
        status: 'pending',
        proofUrl: sanitizeSafeUrl(body.proofUrl),
        referenceNote: String(body.referenceNote || '').trim().slice(0, 300),
        reconciled: false,
        reconciledAt: null,
        reconciledBy: null,
        paidAt: null,
        createdAt: now,
        updatedAt: now,
      };

      const saved = await upsertEcosystemPayment(payment);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'payment.create',
        targetType: 'payment',
        targetId: saved.id,
        summary: `Membuat invoice ${saved.invoiceCode} (${saved.packageName})`,
        changes: { amountIdr: saved.amountIdr, userEmail: saved.userEmail },
        ipAddress: deps.getClientIp(req),
      });

      return res.status(201).json({ ok: true, payment: saved });
    })
  );

  app.post(
    `${adminPrefix}/payments/:paymentId/confirm`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const paymentId = String(req.params.paymentId || '');
      const all = await listEcosystemPayments();
      const existing = all.find((p) => p.id === paymentId);
      if (!existing) {
        return res.status(404).json({ error: 'Transaksi pembayaran tidak ditemukan.' });
      }

      const body = (req.body || {}) as { activateSubscription?: boolean; referenceNote?: string };
      const now = Date.now();
      let subscriptionId = existing.subscriptionId;

      if (body.activateSubscription !== false) {
        const pkg = await getEcosystemPackageById(existing.packageId);
        if (pkg) {
          const newSub = await upsertEcosystemSubscription({
            id: subscriptionId || `sub_${crypto.randomBytes(6).toString('hex')}`,
            userId: existing.userId,
            productId: pkg.productId,
            packageId: pkg.id,
            packageCode: pkg.code,
            packageName: pkg.name,
            status: 'active',
            startsAt: now,
            expiresAt: now + pkg.durationDays * 24 * 60 * 60 * 1000,
            graceEndsAt: null,
            customAccess: null,
            customStorageLimitMb: null,
            notes: `Diaktifkan otomatis dari invoice ${existing.invoiceCode}`,
            createdAt: now,
            updatedAt: now,
          });
          subscriptionId = newSub.id;
        }
      }

      const saved = await upsertEcosystemPayment({
        ...existing,
        status: 'paid',
        paidAt: now,
        subscriptionId,
        referenceNote: body.referenceNote ? String(body.referenceNote).slice(0, 300) : existing.referenceNote,
      });

      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'payment.confirm',
        targetType: 'payment',
        targetId: saved.id,
        summary: `Mengonfirmasi pembayaran ${saved.invoiceCode} (Rp${saved.amountIdr.toLocaleString('id-ID')})`,
        changes: { status: 'paid', subscriptionId },
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, payment: saved });
    })
  );

  app.post(
    `${adminPrefix}/payments/:paymentId/reconcile`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const paymentId = String(req.params.paymentId || '');
      const all = await listEcosystemPayments();
      const existing = all.find((p) => p.id === paymentId);
      if (!existing) {
        return res.status(404).json({ error: 'Transaksi pembayaran tidak ditemukan.' });
      }
      const saved = await upsertEcosystemPayment({
        ...existing,
        reconciled: true,
        reconciledAt: Date.now(),
        reconciledBy: req.authUser!.email,
      });

      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'payment.reconcile',
        targetType: 'payment',
        targetId: saved.id,
        summary: `Merekonsiliasi pembayaran ${saved.invoiceCode}`,
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, payment: saved });
    })
  );

  // 6.8 AI & API Management (Platform Providers — Encrypted at Rest)
  app.get(
    `${adminPrefix}/ai-providers`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const [providers, userKeys] = await Promise.all([
        listAiProvidersInternal(),
        listUserAiKeysInternal(),
      ]);
      res.json({
        ok: true,
        providers: providers.map(stripEncryptedField),
        userByoKeysCount: userKeys.length,
        totalByoRequestsUsed: userKeys.reduce((sum, k) => sum + k.requestsUsed, 0),
      });
    })
  );

  app.post(
    `${adminPrefix}/ai-providers`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const providerType = String(body.providerType || 'custom') as AiProviderType;
      if (!['gemini', 'openai', 'anthropic', 'openrouter', 'custom'].includes(providerType)) {
        return res.status(400).json({ error: 'Tipe provider AI tidak valid.' });
      }
      const name = String(body.name || '').trim();
      const defaultModel = String(body.defaultModel || '').trim();
      if (!name || !defaultModel) {
        return res.status(400).json({ error: 'Nama provider dan defaultModel wajib diisi.' });
      }

      let baseUrl: string;
      try {
        baseUrl = resolveProviderBaseUrl(providerType, String(body.baseUrl || ''));
      } catch (err) {
        return res.status(400).json({ error: err instanceof Error ? err.message : 'Base URL tidak valid.' });
      }

      const rawKey = String(body.apiKey || '').trim();
      const encryptedApiKey = rawKey ? encryptVaultSecret(rawKey) : '';
      const maskedApiKey = rawKey ? maskVaultSecret(rawKey) : '';

      const record: EcosystemAiProviderRecord = {
        id: `provider_${crypto.randomBytes(6).toString('hex')}`,
        name: name.slice(0, 80),
        providerType,
        baseUrl,
        defaultModel: defaultModel.slice(0, 100),
        availableModels: Array.isArray(body.availableModels)
          ? body.availableModels.map((m) => String(m).trim()).filter(Boolean).slice(0, 30)
          : [defaultModel],
        enabled: false, // Must be validated or explicitly enabled
        hasApiKey: Boolean(encryptedApiKey),
        maskedApiKey,
        encryptedApiKey,
        monthlyRequestLimit: Math.max(0, Math.round(Number(body.monthlyRequestLimit ?? 5000))),
        requestsUsed: 0,
        lastTestStatus: 'untested',
        lastTestedAt: null,
        lastError: '',
        updatedAt: Date.now(),
      };

      const saved = await upsertAiProviderInternal(record);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'ai_provider.create',
        targetType: 'ai_provider',
        targetId: saved.id,
        summary: `Menambahkan provider AI ${saved.name}`,
        changes: { providerType: saved.providerType, hasApiKey: saved.hasApiKey },
        ipAddress: deps.getClientIp(req),
      });

      return res.status(201).json({ ok: true, provider: stripEncryptedField(saved) });
    })
  );

  app.patch(
    `${adminPrefix}/ai-providers/:providerId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const providerId = String(req.params.providerId || '');
      const all = await listAiProvidersInternal();
      const existing = all.find((p) => p.id === providerId);
      if (!existing) {
        return res.status(404).json({ error: 'Provider AI tidak ditemukan.' });
      }
      const body = (req.body || {}) as Record<string, unknown>;
      let baseUrl = existing.baseUrl;
      if (typeof body.baseUrl === 'string' && body.baseUrl.trim()) {
        try {
          baseUrl = resolveProviderBaseUrl(existing.providerType, body.baseUrl);
        } catch (err) {
          return res.status(400).json({ error: err instanceof Error ? err.message : 'Base URL tidak valid.' });
        }
      }

      let encryptedApiKey = existing.encryptedApiKey || '';
      let maskedApiKey = existing.maskedApiKey || '';
      if (body.removeKey === true) {
        encryptedApiKey = '';
        maskedApiKey = '';
      } else if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
        encryptedApiKey = encryptVaultSecret(body.apiKey.trim());
        maskedApiKey = maskVaultSecret(body.apiKey.trim());
      }

      const next: EcosystemAiProviderRecord = {
        ...existing,
        ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim().slice(0, 80) } : {}),
        baseUrl,
        ...(typeof body.defaultModel === 'string' && body.defaultModel.trim()
          ? { defaultModel: body.defaultModel.trim().slice(0, 100) }
          : {}),
        ...(Array.isArray(body.availableModels)
          ? { availableModels: body.availableModels.map((m) => String(m).trim()).filter(Boolean).slice(0, 30) }
          : {}),
        ...(typeof body.monthlyRequestLimit === 'number' && Number.isFinite(body.monthlyRequestLimit)
          ? { monthlyRequestLimit: Math.max(0, Math.round(body.monthlyRequestLimit)) }
          : {}),
        ...(typeof body.enabled === 'boolean' ? { enabled: body.enabled && Boolean(encryptedApiKey) } : {}),
        encryptedApiKey,
        maskedApiKey,
        hasApiKey: Boolean(encryptedApiKey),
      };

      const saved = await upsertAiProviderInternal(next);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'ai_provider.update',
        targetType: 'ai_provider',
        targetId: saved.id,
        summary: `Memperbarui provider AI ${saved.name}`,
        changes: { enabled: saved.enabled, hasApiKey: saved.hasApiKey, defaultModel: saved.defaultModel },
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, provider: stripEncryptedField(saved) });
    })
  );

  app.post(
    `${adminPrefix}/ai-providers/:providerId/test`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const providerId = String(req.params.providerId || '');
      const all = await listAiProvidersInternal();
      const existing = all.find((p) => p.id === providerId);
      if (!existing) {
        return res.status(404).json({ error: 'Provider AI tidak ditemukan.' });
      }
      if (!existing.encryptedApiKey) {
        return res.status(400).json({ error: 'API key provider belum disimpan.' });
      }
      const rawKey = decryptVaultSecret(existing.encryptedApiKey);
      const result = await testAiProviderConnection({
        providerType: existing.providerType,
        baseUrl: existing.baseUrl,
        apiKey: rawKey,
        model: existing.defaultModel,
      });

      const updated = await upsertAiProviderInternal({
        ...existing,
        lastTestStatus: result.ok ? 'ok' : 'failed',
        lastTestedAt: Date.now(),
        lastError: result.ok ? '' : result.message,
      });

      return res.status(result.ok ? 200 : 400).json({
        ok: result.ok,
        message: result.message,
        modelsCount: result.modelsCount,
        provider: stripEncryptedField(updated),
      });
    })
  );

  app.delete(
    `${adminPrefix}/ai-providers/:providerId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const providerId = String(req.params.providerId || '');
      const ok = await deleteAiProvider(providerId);
      if (!ok) return res.status(404).json({ error: 'Provider AI tidak ditemukan.' });
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'ai_provider.delete',
        targetType: 'ai_provider',
        targetId: providerId,
        summary: `Menghapus provider AI ${providerId}`,
        ipAddress: deps.getClientIp(req),
      });
      return res.json({ ok: true });
    })
  );

  // 6.9 Storage Management
  app.get(
    `${adminPrefix}/storage`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const [assets, settings, users] = await Promise.all([
        listDesignAssets(),
        getEcosystemSettings(),
        listUsers(),
      ]);
      const userMap = new Map(users.map((u) => [u.id, u]));
      const perUserMap = new Map<string, { userId: string; email: string; name: string; bytes: number; files: number }>();

      for (const a of assets) {
        const u = userMap.get(a.ownerUserId);
        const curr = perUserMap.get(a.ownerUserId) || {
          userId: a.ownerUserId,
          email: u?.email || 'unknown',
          name: u?.name || 'Pengguna',
          bytes: 0,
          files: 0,
        };
        curr.bytes += a.sizeBytes;
        curr.files += 1;
        perUserMap.set(a.ownerUserId, curr);
      }

      const totalDesignBytes = assets.reduce((sum, a) => sum + a.sizeBytes, 0);
      res.json({
        ok: true,
        limits: {
          defaultDesignStorageLimitMb: settings.defaultDesignStorageLimitMb,
          defaultStudioStorageLimitMb: settings.defaultStudioStorageLimitMb,
        },
        usageByProduct: {
          idea_design: { totalBytes: totalDesignBytes, fileCount: assets.length },
        },
        usageByUser: Array.from(perUserMap.values()).sort((a, b) => b.bytes - a.bytes),
        assets: assets.slice(0, 100),
      });
    })
  );

  app.patch(
    `${adminPrefix}/storage/limits`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as {
        defaultDesignStorageLimitMb?: number;
        defaultStudioStorageLimitMb?: number;
      };
      const updated = await saveEcosystemSettings({
        ...(typeof body.defaultDesignStorageLimitMb === 'number' && body.defaultDesignStorageLimitMb >= 50
          ? { defaultDesignStorageLimitMb: Math.round(body.defaultDesignStorageLimitMb) }
          : {}),
        ...(typeof body.defaultStudioStorageLimitMb === 'number' && body.defaultStudioStorageLimitMb >= 50
          ? { defaultStudioStorageLimitMb: Math.round(body.defaultStudioStorageLimitMb) }
          : {}),
      });
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'storage.update_limits',
        targetType: 'settings',
        targetId: 'default',
        summary: 'Memperbarui batas kapasitas penyimpanan ekosistem',
        changes: {
          defaultDesignStorageLimitMb: updated.defaultDesignStorageLimitMb,
          defaultStudioStorageLimitMb: updated.defaultStudioStorageLimitMb,
        },
        ipAddress: deps.getClientIp(req),
      });
      return res.json({ ok: true, settings: updated });
    })
  );

  app.delete(
    `${adminPrefix}/storage/assets/:assetId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const assetId = String(req.params.assetId || '');
      const deleted = await deleteDesignAsset(assetId);
      if (!deleted) return res.status(404).json({ error: 'Aset tidak ditemukan.' });
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'storage.delete_asset',
        targetType: 'design_asset',
        targetId: assetId,
        summary: `Menghapus aset ${assetId}`,
        ipAddress: deps.getClientIp(req),
      });
      return res.json({ ok: true });
    })
  );

  // 6.10 Analytics & Audit Log
  app.get(
    `${adminPrefix}/analytics`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const [users, subs, payments, designProjects, templates, studioProjects, auditLogs] =
        await Promise.all([
          listUsers(),
          listEcosystemSubscriptions(),
          listEcosystemPayments(),
          listDesignProjects(),
          listDesignTemplates(),
          listProjectEntries(),
          listEcosystemAuditLogs(100),
        ]);

      const packageBreakdown: Record<string, number> = {};
      for (const s of subs) {
        packageBreakdown[s.packageCode] = (packageBreakdown[s.packageCode] || 0) + 1;
      }

      res.json({
        ok: true,
        analytics: {
          totalUsers: users.length,
          ideaStudioProjects: studioProjects.length,
          ideaDesignProjects: designProjects.length,
          ideaDesignTemplates: templates.length,
          subscriptionsByStatus: {
            active: subs.filter((s) => s.status === 'active').length,
            trial: subs.filter((s) => s.status === 'trial').length,
            pending: subs.filter((s) => s.status === 'pending').length,
            expired: subs.filter((s) => s.status === 'expired').length,
            suspended: subs.filter((s) => s.status === 'suspended').length,
            cancelled: subs.filter((s) => s.status === 'cancelled').length,
          },
          subscriptionsByPackage: packageBreakdown,
          revenuePaidIdr: payments
            .filter((p) => p.status === 'paid')
            .reduce((sum, p) => sum + p.amountIdr, 0),
          adminActionsCount: auditLogs.length,
        },
      });
    })
  );

  app.get(
    `${adminPrefix}/audit-logs`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const limit = Number(req.query.limit ?? 100);
      const logs = await listEcosystemAuditLogs(Number.isFinite(limit) ? limit : 100);
      res.json({ ok: true, logs });
    })
  );

  // 6.2 Settings (including Cross-Subdomain / Cross-Domain CORS Allowlist!)
  app.get(
    `${adminPrefix}/settings`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const settings = await getEcosystemSettings();
      res.json({ ok: true, settings });
    })
  );

  app.patch(
    `${adminPrefix}/settings`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const saved = await saveEcosystemSettings({
        ...(typeof body.ecosystemName === 'string' && body.ecosystemName.trim()
          ? { ecosystemName: body.ecosystemName.trim().slice(0, 80) }
          : {}),
        ...(Array.isArray(body.allowedOrigins)
          ? { allowedOrigins: body.allowedOrigins.map((o) => String(o)) }
          : {}),
        ...(typeof body.defaultDesignStorageLimitMb === 'number' &&
        body.defaultDesignStorageLimitMb >= 50
          ? { defaultDesignStorageLimitMb: Math.round(body.defaultDesignStorageLimitMb) }
          : {}),
        ...(typeof body.defaultStudioStorageLimitMb === 'number' &&
        body.defaultStudioStorageLimitMb >= 50
          ? { defaultStudioStorageLimitMb: Math.round(body.defaultStudioStorageLimitMb) }
          : {}),
        ...(typeof body.enableProductSelector === 'boolean'
          ? { enableProductSelector: body.enableProductSelector }
          : {}),
        ...(Array.isArray(body.paymentMethods)
          ? {
              paymentMethods: body.paymentMethods
                .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
                .slice(0, 20)
                .map((m, idx) => ({
                  id: String(m.id || `eco_pay_${idx + 1}`).trim().slice(0, 50),
                  label: String(m.label || 'Metode Pembayaran').trim().slice(0, 80),
                  type: (['bank_transfer', 'qris', 'ewallet', 'manual'].includes(String(m.type || ''))
                    ? m.type
                    : 'bank_transfer') as 'bank_transfer' | 'qris' | 'ewallet' | 'manual',
                  accountName: String(m.accountName || '').trim().slice(0, 100),
                  accountNumber: String(m.accountNumber || '').trim().slice(0, 80),
                  instructions: String(m.instructions || '').trim().slice(0, 300),
                  enabled: m.enabled !== false,
                })),
            }
          : {}),
      });

      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'settings.update',
        targetType: 'settings',
        targetId: 'default',
        summary: 'Memperbarui pengaturan IDEA Ecosystem & CORS allowlist',
        changes: {
          allowedOriginsCount: saved.allowedOrigins.length,
          enableProductSelector: saved.enableProductSelector,
        },
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, settings: saved });
    })
  );

  // 9b. Superadmin Curated Pinterest Explore Gallery (Official Pinterest URLs only — Zero Scraping)
  app.put(
    `${adminPrefix}/pinterest/curated`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as { items?: unknown[] };
      const rawList = Array.isArray(body.items) ? body.items : [];
      const isOfficialPinterest = (rawUrl: string): boolean => {
        try {
          const parsed = new URL(rawUrl);
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
          const host = parsed.hostname.toLowerCase();
          return host === 'pinterest.com' || host.endsWith('.pinterest.com') || host === 'pin.it';
        } catch {
          return false;
        }
      };

      const sanitized: Array<{
        id: string;
        title: string;
        url: string;
        category: string;
        notes: string;
      }> = [];

      for (let i = 0; i < Math.min(rawList.length, 24); i++) {
        const entry = rawList[i] as Record<string, unknown> | null;
        if (!entry || typeof entry !== 'object') continue;
        const url = String(entry.url || '').trim();
        if (!isOfficialPinterest(url)) {
          return res.status(400).json({
            error: `Tautan kurasi #${i + 1} wajib berasal dari domain resmi pinterest.com atau pin.it.`,
          });
        }
        sanitized.push({
          id: String(entry.id || `cur_${crypto.randomBytes(4).toString('hex')}`).trim().slice(0, 60),
          title: String(entry.title || 'Inspirasi Pinterest').trim().slice(0, 120),
          url,
          category: String(entry.category || 'Poster').trim().slice(0, 60),
          notes: String(entry.notes || '').trim().slice(0, 240),
        });
      }

      const products = await listEcosystemProducts();
      const designProd = products.find((p) => p.id === 'idea_design');
      const nextConfig: Record<string, unknown> = {
        ...(designProd?.integrationConfig || {}),
        curatedPinterestItems: sanitized,
      };
      await updateEcosystemProduct('idea_design', { integrationConfig: nextConfig });

      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'pinterest.curated.update',
        targetType: 'product',
        targetId: 'idea_design',
        summary: `Memperbarui ${sanitized.length} item galeri kurasi Pinterest Explore`,
        changes: { count: sanitized.length },
        ipAddress: deps.getClientIp(req),
      });

      return res.json({ ok: true, items: sanitized });
    })
  );

  // 10. Superadmin Template Engine CRUD (IDEA Design Templates)
  app.get(
    `${adminPrefix}/design-templates`,
    requireEcosystemAdmin,
    asyncHandler(async (_req: EcosystemAuthRequest, res) => {
      const templates = await listDesignTemplates();
      res.json({ ok: true, templates });
    })
  );

  app.post(
    `${adminPrefix}/design-templates`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const name = String(body.name || '').trim();
      if (!name) {
        return res.status(400).json({ error: 'Nama template wajib diisi.' });
      }
      const dims = (body.dimensions || {}) as {
        width?: number;
        height?: number;
        aspectLabel?: string;
      };
      const now = Date.now();
      const tpl: DesignTemplateRecord = {
        id: `tpl_${crypto.randomBytes(6).toString('hex')}`,
        name: name.slice(0, 100),
        description: String(body.description || '').trim().slice(0, 400),
        category: String(body.category || 'Promosi produk').trim().slice(0, 60),
        platform: (['instagram', 'facebook', 'whatsapp', 'youtube', 'website', 'other'].includes(
          String(body.platform || '')
        )
          ? body.platform
          : 'instagram') as DesignTemplateRecord['platform'],
        tier: body.tier === 'premium' ? 'premium' : 'free',
        isActive: body.isActive !== false,
        dimensions: {
          width: Math.max(100, Math.min(4096, Math.round(Number(dims.width ?? 1080)))),
          height: Math.max(100, Math.min(4096, Math.round(Number(dims.height ?? 1080)))),
          aspectLabel: String(dims.aspectLabel || '1:1').slice(0, 20),
        },
        background: String(body.background || '#FFFFFF').slice(0, 40),
        fabricJson:
          body.fabricJson && typeof body.fabricJson === 'object'
            ? (body.fabricJson as Record<string, unknown>)
            : { version: '6.0.0', objects: [] },
        previewUrl: sanitizeSafeUrl(body.previewUrl),
        editableProperties: Array.isArray(body.editableProperties)
          ? body.editableProperties.map((p) => String(p).trim()).filter(Boolean).slice(0, 50)
          : [],
        usageCount: 0,
        createdByUserId: req.authUser!.id,
        createdAt: now,
        updatedAt: now,
      };

      const saved = await upsertDesignTemplate(tpl);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'design_template.create',
        targetType: 'design_template',
        targetId: saved.id,
        summary: `Membuat template IDEA Design "${saved.name}" (${saved.tier})`,
        ipAddress: deps.getClientIp(req),
      });

      return res.status(201).json({ ok: true, template: saved });
    })
  );

  app.patch(
    `${adminPrefix}/design-templates/:templateId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const existing = await getDesignTemplateById(String(req.params.templateId || ''));
      if (!existing) {
        return res.status(404).json({ error: 'Template tidak ditemukan.' });
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const next: DesignTemplateRecord = {
        ...existing,
        ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim().slice(0, 100) } : {}),
        ...(typeof body.description === 'string' ? { description: body.description.trim().slice(0, 400) } : {}),
        ...(typeof body.category === 'string' && body.category.trim()
          ? { category: body.category.trim().slice(0, 60) }
          : {}),
        ...(body.tier === 'free' || body.tier === 'premium' ? { tier: body.tier } : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
        ...(typeof body.background === 'string' ? { background: body.background.slice(0, 40) } : {}),
        ...(body.fabricJson && typeof body.fabricJson === 'object'
          ? { fabricJson: body.fabricJson as Record<string, unknown> }
          : {}),
        ...(typeof body.previewUrl === 'string' ? { previewUrl: sanitizeSafeUrl(body.previewUrl) } : {}),
        ...(Array.isArray(body.editableProperties)
          ? {
              editableProperties: body.editableProperties
                .map((p) => String(p).trim())
                .filter(Boolean)
                .slice(0, 50),
            }
          : {}),
      };
      const saved = await upsertDesignTemplate(next);
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'design_template.update',
        targetType: 'design_template',
        targetId: saved.id,
        summary: `Memperbarui template IDEA Design "${saved.name}"`,
        changes: { tier: saved.tier, isActive: saved.isActive },
        ipAddress: deps.getClientIp(req),
      });
      return res.json({ ok: true, template: saved });
    })
  );

  app.delete(
    `${adminPrefix}/design-templates/:templateId`,
    requireEcosystemAdmin,
    asyncHandler(async (req: EcosystemAuthRequest, res) => {
      const templateId = String(req.params.templateId || '');
      const deleted = await deleteDesignTemplate(templateId);
      if (!deleted) return res.status(404).json({ error: 'Template tidak ditemukan.' });
      await recordEcosystemAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorName: req.authUser!.name,
        action: 'design_template.delete',
        targetType: 'design_template',
        targetId: templateId,
        summary: `Menghapus template IDEA Design ${templateId}`,
        ipAddress: deps.getClientIp(req),
      });
      return res.json({ ok: true });
    })
  );
}
