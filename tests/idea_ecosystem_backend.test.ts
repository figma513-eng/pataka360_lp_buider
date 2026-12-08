import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

import { createApp } from '../server.ts';
import { resetDbConnectionCheck } from '../src/db/index.ts';
import { resetJsonStoreCacheForTests } from '../src/db/repository.ts';
import { resetEcosystemStoreCacheForTests } from '../src/server/ecosystem/ecosystemRepository.ts';
import { resetCachedSecretForTests } from '../src/server/secrets.ts';
import {
  decryptVaultSecret,
  encryptVaultSecret,
  maskVaultSecret,
} from '../src/server/ecosystem/cryptoVault.ts';
import {
  matchesAllowedOrigin,
  normalizeAllowedOriginPattern,
} from '../src/server/ecosystem/corsGuard.ts';

// Minimal valid 1x1 PNG binary
const TINY_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// Minimal valid WebP header (RIFF....WEBP)
const TINY_WEBP_B64 = Buffer.from([
  0x52, 0x49, 0x46, 0x46, // RIFF
  0x1a, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, // WEBP
  0x56, 0x50, 0x38, 0x20,
  0x0e, 0x00, 0x00, 0x00,
]).toString('base64');

describe('IDEA Ecosystem Backend — Compatibility, Security, Control Center & IDEA Design APIs', () => {
  let tmpDir: string;
  let server: http.Server;
  let baseUrl: string;
  let adminToken = '';
  let adminUserId = '';
  let basicUserToken = '';
  let basicUserId = '';
  let apiUserToken = '';
  let apiUserId = '';
  let createdProjectId = '';
  let createdPaymentId = '';
  let createdTemplateId = '';
  let createdAssetId = '';

  const prevEnv = {
    LYNK_DATA_DIR: process.env.LYNK_DATA_DIR,
    DB_ENGINE: process.env.DB_ENGINE,
    NODE_ENV: process.env.NODE_ENV,
    ECOSYSTEM_ALLOWED_ORIGINS: process.env.ECOSYSTEM_ALLOWED_ORIGINS,
    ECOSYSTEM_ENCRYPTION_KEY: process.env.ECOSYSTEM_ENCRYPTION_KEY,
  };

  before(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'idea-eco-test-'));
    process.env.LYNK_DATA_DIR = tmpDir;
    process.env.DB_ENGINE = 'local-json';
    process.env.NODE_ENV = 'test';
    process.env.ECOSYSTEM_ALLOWED_ORIGINS =
      'https://design.idea.id,https://admin.idea.id,https://*.ideacorp.app';
    process.env.ECOSYSTEM_ENCRYPTION_KEY = 'test-ecosystem-encryption-key-32-chars-minimum!';

    resetCachedSecretForTests();
    resetJsonStoreCacheForTests();
    resetEcosystemStoreCacheForTests();
    await resetDbConnectionCheck();

    const app = await createApp({ attachViteOrStatic: false });
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    // Bootstrap Super Admin via existing untouched endpoint
    const bootRes = await fetch(`${baseUrl}/api/auth/bootstrap-super-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Owner Ekosistem',
        email: 'owner@idea.test',
        password: 'SuperSecretPassword123!',
      }),
    });
    assert.equal(bootRes.status, 201);
    const bootJson = (await bootRes.json()) as { user: { id: string } };
    adminUserId = bootJson.user.id;

    // Register two standard users via existing untouched endpoint
    const regBasic = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kreator Basic',
        email: 'basic@idea.test',
        password: 'UserPassword123!',
      }),
    });
    assert.equal(regBasic.status, 201);
    basicUserId = ((await regBasic.json()) as { user: { id: string } }).user.id;

    const regApi = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kreator API',
        email: 'apiuser@idea.test',
        password: 'UserPassword123!',
      }),
    });
    assert.equal(regApi.status, 201);
    apiUserId = ((await regApi.json()) as { user: { id: string } }).user.id;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    if (prevEnv.LYNK_DATA_DIR === undefined) delete process.env.LYNK_DATA_DIR;
    else process.env.LYNK_DATA_DIR = prevEnv.LYNK_DATA_DIR;
    if (prevEnv.DB_ENGINE === undefined) delete process.env.DB_ENGINE;
    else process.env.DB_ENGINE = prevEnv.DB_ENGINE;
    if (prevEnv.NODE_ENV === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv.NODE_ENV;
    if (prevEnv.ECOSYSTEM_ALLOWED_ORIGINS === undefined)
      delete process.env.ECOSYSTEM_ALLOWED_ORIGINS;
    else process.env.ECOSYSTEM_ALLOWED_ORIGINS = prevEnv.ECOSYSTEM_ALLOWED_ORIGINS;
    if (prevEnv.ECOSYSTEM_ENCRYPTION_KEY === undefined) delete process.env.ECOSYSTEM_ENCRYPTION_KEY;
    else process.env.ECOSYSTEM_ENCRYPTION_KEY = prevEnv.ECOSYSTEM_ENCRYPTION_KEY;

    resetJsonStoreCacheForTests();
    resetEcosystemStoreCacheForTests();
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  });

  it('1. Vault encryption & strict CORS origin helper work securely', () => {
    const sampleKey = 'sk-live-secret-998877665544332211';
    const enc = encryptVaultSecret(sampleKey);
    assert.ok(enc.startsWith('enc:v1:'));
    assert.ok(!enc.includes(sampleKey));
    assert.equal(decryptVaultSecret(enc), sampleKey);
    assert.equal(maskVaultSecret(sampleKey), 'sk-l••••••••2211');

    // Bare wildcard "*" must be rejected
    assert.equal(normalizeAllowedOriginPattern('*'), null);
    assert.equal(normalizeAllowedOriginPattern('https://*.idea.id'), 'https://*.idea.id');
    assert.equal(
      matchesAllowedOrigin('https://design.idea.id', ['https://*.idea.id']),
      true
    );
    assert.equal(
      matchesAllowedOrigin('https://evil-idea.id', ['https://*.idea.id']),
      false
    );
  });

  it('2. Cross-subdomain/domain CORS allows allowlisted origins and blocks unauthorized origins', async () => {
    const okPreflight = await fetch(`${baseUrl}/api/ecosystem/me`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://design.idea.id' },
    });
    assert.equal(okPreflight.status, 204);
    assert.equal(okPreflight.headers.get('access-control-allow-origin'), 'https://design.idea.id');
    assert.equal(okPreflight.headers.get('access-control-allow-credentials'), 'true');

    const wildcardSubdomain = await fetch(`${baseUrl}/api/ecosystem/me`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://studio.ideacorp.app' },
    });
    assert.equal(wildcardSubdomain.status, 204);
    assert.equal(
      wildcardSubdomain.headers.get('access-control-allow-origin'),
      'https://studio.ideacorp.app'
    );

    const blockedPreflight = await fetch(`${baseUrl}/api/ecosystem/me`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(blockedPreflight.status, 403);
    assert.equal(blockedPreflight.headers.get('access-control-allow-origin'), null);

    // Cross-site POST from non-allowlisted origin must still be blocked by CSRF guard
    const blockedPost = await fetch(`${baseUrl}/api/ecosystem/auth/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example.com',
        'Sec-Fetch-Site': 'cross-site',
      },
      body: JSON.stringify({ email: 'owner@idea.test', password: 'SuperSecretPassword123!' }),
    });
    assert.equal(blockedPost.status, 403);
  });

  it('3. Cross-domain Bearer auth exchange reuses existing accounts without altering IDEA Studio login', async () => {
    // Allowlisted cross-domain login via /api/ecosystem/auth/exchange
    const adminEx = await fetch(`${baseUrl}/api/ecosystem/auth/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://admin.idea.id',
        'Sec-Fetch-Site': 'cross-site',
      },
      body: JSON.stringify({ email: 'owner@idea.test', password: 'SuperSecretPassword123!' }),
    });
    assert.equal(adminEx.status, 200);
    assert.equal(adminEx.headers.get('access-control-allow-origin'), 'https://admin.idea.id');
    const adminData = (await adminEx.json()) as {
      accessToken: string;
      controlCenterAccess: { enabled: boolean };
      ideaStudioAccess: { role: string };
    };
    assert.ok(adminData.accessToken);
    assert.equal(adminData.controlCenterAccess.enabled, true);
    assert.equal(adminData.ideaStudioAccess.role, 'super_admin');
    adminToken = adminData.accessToken;

    // Basic & API users exchange tokens
    const basicEx = await fetch(`${baseUrl}/api/ecosystem/auth/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://design.idea.id' },
      body: JSON.stringify({ email: 'basic@idea.test', password: 'UserPassword123!' }),
    });
    assert.equal(basicEx.status, 200);
    basicUserToken = ((await basicEx.json()) as { accessToken: string }).accessToken;

    const apiEx = await fetch(`${baseUrl}/api/ecosystem/auth/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://design.idea.id' },
      body: JSON.stringify({ email: 'apiuser@idea.test', password: 'UserPassword123!' }),
    });
    assert.equal(apiEx.status, 200);
    apiUserToken = ((await apiEx.json()) as { accessToken: string }).accessToken;

    // Existing /api/auth/me works with the exact same Bearer token
    const legacyMe = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(legacyMe.status, 200);
    const legacyBody = (await legacyMe.json()) as { authenticated: boolean; user: { id: string } };
    assert.equal(legacyBody.authenticated, true);
    assert.equal(legacyBody.user.id, adminUserId);
  });

  it('4. Control Center enforces Super Admin RBAC and serves all administrative modules + audit logs', async () => {
    // Non-superadmin MUST be rejected with 403
    const forbiddenRes = await fetch(`${baseUrl}/api/ecosystem/admin/dashboard`, {
      headers: { Authorization: `Bearer ${basicUserToken}` },
    });
    assert.equal(forbiddenRes.status, 403);

    // Super Admin accesses Dashboard, Products, Packages (3 IDEA Design tiers)
    const dashRes = await fetch(`${baseUrl}/api/ecosystem/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dashRes.status, 200);
    const dash = (await dashRes.json()) as { summary: { totalUsers: number; activeProducts: number } };
    assert.equal(dash.summary.totalUsers, 3);
    assert.equal(dash.summary.activeProducts, 2);

    const pkgRes = await fetch(`${baseUrl}/api/ecosystem/admin/packages?productId=idea_design`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(pkgRes.status, 200);
    const pkgJson = (await pkgRes.json()) as {
      packages: Array<{ code: string; priceIdr: number; durationDays: number }>;
    };
    assert.equal(pkgJson.packages.length, 3);
    assert.equal(pkgJson.packages.find((p) => p.code === 'idea_basic')?.priceIdr, 305000);
    assert.equal(pkgJson.packages.find((p) => p.code === 'idea_plus_assistant')?.priceIdr, 377000);
    assert.equal(pkgJson.packages.find((p) => p.code === 'idea_plus_api')?.priceIdr, 477000);

    // Assign IDEA Basic subscription to basicUser via Payment Confirm flow
    const payCreate = await fetch(`${baseUrl}/api/ecosystem/admin/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        userId: basicUserId,
        packageId: 'pkg_idea_basic',
        paymentMethod: 'bank_transfer',
      }),
    });
    assert.equal(payCreate.status, 201);
    createdPaymentId = ((await payCreate.json()) as { payment: { id: string } }).payment.id;

    const payConfirm = await fetch(
      `${baseUrl}/api/ecosystem/admin/payments/${createdPaymentId}/confirm`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ activateSubscription: true }),
      }
    );
    assert.equal(payConfirm.status, 200);

    const payReconcile = await fetch(
      `${baseUrl}/api/ecosystem/admin/payments/${createdPaymentId}/reconcile`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(payReconcile.status, 200);

    // Assign IDEA Plus Setting API subscription to apiUser directly
    const subApi = await fetch(`${baseUrl}/api/ecosystem/admin/subscriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        userId: apiUserId,
        packageId: 'pkg_idea_plus_api',
        status: 'active',
      }),
    });
    assert.equal(subApi.status, 201);

    // Superadmin creates a new Design Template
    const tplCreate = await fetch(`${baseUrl}/api/ecosystem/admin/design-templates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Promo Kopi 4:5',
        category: 'Promosi produk',
        platform: 'instagram',
        tier: 'free',
        dimensions: { width: 1080, height: 1350, aspectLabel: '4:5' },
        background: '#FFFBEB',
        fabricJson: { version: '6.0.0', objects: [] },
      }),
    });
    assert.equal(tplCreate.status, 201);
    createdTemplateId = ((await tplCreate.json()) as { template: { id: string } }).template.id;

    // Audit log recorded all admin actions
    const auditRes = await fetch(`${baseUrl}/api/ecosystem/admin/audit-logs`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(auditRes.status, 200);
    const auditJson = (await auditRes.json()) as { logs: Array<{ action: string }> };
    assert.ok(auditJson.logs.some((l) => l.action === 'payment.confirm'));
    assert.ok(auditJson.logs.some((l) => l.action === 'design_template.create'));
  });

  it('5. IDEA Design enforces package gating, project ownership isolation, autosave & restore', async () => {
    // Basic user can create project from free template
    const createProj = await fetch(`${baseUrl}/api/design/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${basicUserToken}`,
      },
      body: JSON.stringify({
        title: 'Poster Kopi Susu',
        platform: 'instagram',
        sourceTemplateId: createdTemplateId,
      }),
    });
    assert.equal(createProj.status, 201);
    createdProjectId = ((await createProj.json()) as { project: { id: string } }).project.id;

    // Basic user CANNOT use premium template
    const blockedPremium = await fetch(`${baseUrl}/api/design/templates/tpl_story_promo_916`, {
      headers: { Authorization: `Bearer ${basicUserToken}` },
    });
    assert.equal(blockedPremium.status, 403);

    // Autosave + Restore on Basic user's project
    const autosaveRes = await fetch(
      `${baseUrl}/api/design/projects/${createdProjectId}/autosave`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${basicUserToken}`,
        },
        body: JSON.stringify({
          fabricJson: { version: '6.0.0', objects: [{ type: 'textbox', text: 'Revisi 2' }] },
        }),
      }
    );
    assert.equal(autosaveRes.status, 200);

    const restoreRes = await fetch(
      `${baseUrl}/api/design/projects/${createdProjectId}/restore`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${basicUserToken}`,
        },
        body: JSON.stringify({ revision: 1 }),
      }
    );
    assert.equal(restoreRes.status, 200);
    const restoredJson = (await restoreRes.json()) as { restoredFromRevision: number };
    assert.equal(restoredJson.restoredFromRevision, 1);

    // Strict ownership isolation: apiUser MUST NOT read or delete basicUser's project
    const crossRead = await fetch(`${baseUrl}/api/design/projects/${createdProjectId}`, {
      headers: { Authorization: `Bearer ${apiUserToken}` },
    });
    assert.equal(crossRead.status, 404);

    const crossDelete = await fetch(`${baseUrl}/api/design/projects/${createdProjectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${apiUserToken}` },
    });
    assert.equal(crossDelete.status, 404);
  });

  it('6. BYO AI API Keys are package-gated, AES-256-GCM encrypted at rest, and never returned plaintext', async () => {
    // Basic user blocked from adding BYO key
    const blockedKey = await fetch(`${baseUrl}/api/design/ai-keys`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${basicUserToken}`,
      },
      body: JSON.stringify({
        providerType: 'openai',
        model: 'gpt-4o-mini',
        apiKey: 'sk-basic-blocked-1234567890',
      }),
    });
    assert.equal(blockedKey.status, 403);

    // Plus Setting API user can store encrypted BYO key
    const rawSecret = 'sk-user-secret-do-not-expose-9876543210';
    const okKey = await fetch(`${baseUrl}/api/design/ai-keys`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiUserToken}`,
      },
      body: JSON.stringify({
        providerType: 'openai',
        label: 'My OpenAI Key',
        model: 'gpt-4o-mini',
        apiKey: rawSecret,
      }),
    });
    assert.equal(okKey.status, 201);
    const okKeyText = await okKey.text();
    assert.ok(!okKeyText.includes(rawSecret), 'Plaintext API key must never appear in HTTP response');
    const parsedKey = JSON.parse(okKeyText) as {
      key: { id: string; enabled: boolean; maskedApiKey: string; encryptedApiKey?: string };
    };
    assert.equal(parsedKey.key.enabled, false);
    assert.equal(parsedKey.key.encryptedApiKey, undefined);
    assert.ok(parsedKey.key.maskedApiKey.endsWith('3210'));

    // Verify raw secret is encrypted on disk as well
    const diskJson = await fs.readFile(path.join(tmpDir, 'idea-ecosystem.json'), 'utf-8');
    assert.ok(!diskJson.includes(rawSecret), 'Plaintext API key must never be stored on disk');
    assert.ok(diskJson.includes('enc:v1:'));
  });

  it('7. Pinterest Explore validates official URLs and Asset Upload validates WebP/PNG magic bytes', async () => {
    // Reject non-Pinterest / javascript URL
    const badPin = await fetch(
      `${baseUrl}/api/design/projects/${createdProjectId}/pinterest-refs`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${basicUserToken}`,
        },
        body: JSON.stringify({ title: 'XSS', url: 'javascript:alert(1)' }),
      }
    );
    assert.equal(badPin.status, 400);

    // Accept official Pinterest URL
    const goodPin = await fetch(
      `${baseUrl}/api/design/projects/${createdProjectId}/pinterest-refs`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${basicUserToken}`,
        },
        body: JSON.stringify({
          title: 'Inspirasi Poster Minimalis',
          url: 'https://www.pinterest.com/pin/1234567890/',
          category: 'Poster',
        }),
      }
    );
    assert.equal(goodPin.status, 201);

    // Reject spoofed HTML disguised as image/webp
    const badAsset = await fetch(`${baseUrl}/api/design/assets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${basicUserToken}`,
      },
      body: JSON.stringify({
        filename: 'evil.webp',
        dataUrl: `data:image/webp;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`,
      }),
    });
    assert.equal(badAsset.status, 400);

    // Accept genuine WebP & PNG binary
    const goodWebp = await fetch(`${baseUrl}/api/design/assets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${basicUserToken}`,
      },
      body: JSON.stringify({
        filename: 'produk.webp',
        projectId: createdProjectId,
        dataUrl: `data:image/webp;base64,${TINY_WEBP_B64}`,
      }),
    });
    assert.equal(goodWebp.status, 201);
    const webpData = (await goodWebp.json()) as { asset: { id: string; mimeType: string } };
    assert.equal(webpData.asset.mimeType, 'image/webp');
    createdAssetId = webpData.asset.id;

    const goodPng = await fetch(`${baseUrl}/api/design/assets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${basicUserToken}`,
      },
      body: JSON.stringify({
        filename: 'logo.png',
        dataUrl: `data:image/png;base64,${TINY_PNG_B64}`,
      }),
    });
    assert.equal(goodPng.status, 201);

    // Owner can fetch binary, other non-admin user gets 403
    const ownerFetch = await fetch(`${baseUrl}/api/design/assets/${createdAssetId}/file`, {
      headers: { Authorization: `Bearer ${basicUserToken}` },
    });
    assert.equal(ownerFetch.status, 200);
    assert.equal(ownerFetch.headers.get('content-type'), 'image/webp');

    const otherFetch = await fetch(`${baseUrl}/api/design/assets/${createdAssetId}/file`, {
      headers: { Authorization: `Bearer ${apiUserToken}` },
    });
    assert.equal(otherFetch.status, 403);
  });
});
