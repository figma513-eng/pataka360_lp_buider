import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type pg from 'pg';
import { getDbState } from '../../db/index.ts';
import type {
  DesignAssetRecord,
  DesignProjectRecord,
  DesignProjectRevisionSnapshot,
  DesignTemplateRecord,
  EcosystemAiProviderRecord,
  EcosystemAuditLogRecord,
  EcosystemPackageFeatures,
  EcosystemPackageRecord,
  EcosystemPaymentRecord,
  EcosystemProductId,
  EcosystemProductRecord,
  EcosystemSettingsRecord,
  EcosystemSubscriptionRecord,
  EcosystemSubscriptionStatus,
  UserDesignAiKeyRecord,
} from '../../types/ecosystem.ts';
import { normalizeAllowedOriginPattern } from './corsGuard.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_SQL_PATH = path.resolve(__dirname, '../../db/ecosystemSchema.sql');

function resolveDataDir(): string {
  return process.env.LYNK_DATA_DIR?.trim()
    ? path.resolve(process.env.LYNK_DATA_DIR.trim())
    : path.resolve(__dirname, '../../../.data');
}

function resolveJsonStorePath(): string {
  return path.join(resolveDataDir(), 'idea-ecosystem.json');
}

function resolveAssetsDir(): string {
  return path.join(resolveDataDir(), 'ecosystem-assets');
}

export const BASIC_DESIGN_FEATURES: EcosystemPackageFeatures = {
  fullEditor: true,
  templates: true,
  premiumTemplates: false,
  basicRemoveBg: true,
  cloudRemoveBg: false,
  conversationalAssistant: false,
  chatEditorCommands: false,
  byoApiEnabled: false,
  aiGenerateImage: false,
  aiGenerateBackground: false,
  aiImageEditing: false,
  aiImageEnhancement: false,
  aiImageVariations: false,
  pinterestExplore: true,
  offlinePwa: true,
};

export const PLUS_ASSISTANT_FEATURES: EcosystemPackageFeatures = {
  ...BASIC_DESIGN_FEATURES,
  premiumTemplates: true,
  conversationalAssistant: true,
  chatEditorCommands: true,
};

export const PLUS_API_FEATURES: EcosystemPackageFeatures = {
  ...PLUS_ASSISTANT_FEATURES,
  cloudRemoveBg: true,
  byoApiEnabled: true,
  aiGenerateImage: true,
  aiGenerateBackground: true,
  aiImageEditing: true,
  aiImageEnhancement: true,
  aiImageVariations: true,
};

export const NO_DESIGN_FEATURES: EcosystemPackageFeatures = {
  fullEditor: false,
  templates: false,
  premiumTemplates: false,
  basicRemoveBg: false,
  cloudRemoveBg: false,
  conversationalAssistant: false,
  chatEditorCommands: false,
  byoApiEnabled: false,
  aiGenerateImage: false,
  aiGenerateBackground: false,
  aiImageEditing: false,
  aiImageEnhancement: false,
  aiImageVariations: false,
  pinterestExplore: false,
  offlinePwa: false,
};

export function createSeedProducts(now = Date.now()): EcosystemProductRecord[] {
  return [
    {
      id: 'idea_studio',
      name: 'IDEA Studio',
      tagline: 'Visual Website & App Builder',
      description:
        'Visual website, landing page, flow pesanan WA, dan app builder berbasis Lynk Builder dengan sistem SaaS & role independen.',
      logoUrl: '',
      frontendUrl: process.env.APP_URL?.trim() || '',
      status: 'active',
      modules: [
        'Visual Builder',
        'Page Builder',
        'Flow Mode',
        'Atur Pesanan',
        'Live Preview',
        'Project Management',
      ],
      integrationConfig: {
        roleManagementMode: 'independent_existing_saas',
        preserveExistingAuth: true,
      },
      updatedAt: now,
    },
    {
      id: 'idea_design',
      name: 'IDEA Design',
      tagline: 'Ide desain milikmu, AI jadi asisten.',
      description:
        'Aplikasi desain grafis berbasis web & PWA dengan Fabric.js, Chat-First Assistant, Interactive Action Cards, dan dukungan API AI milik pengguna.',
      logoUrl: '',
      frontendUrl: process.env.IDEA_DESIGN_URL?.trim() || '',
      status: 'active',
      modules: [
        'Fabric.js Canvas Editor',
        'Chat-First Assistant Engine',
        'Interactive Action Cards',
        'Contextual Inspector',
        'Template Engine',
        'Pinterest Explore',
        'Remove Background Hybrid',
        'BYO AI API Vault',
        'Offline PWA Local-First',
      ],
      integrationConfig: {
        campaignHeadline: 'Bosan desain AI yang gitu-gitu aja?',
        canvasEngine: 'fabric.js',
        localFirstStorage: 'IndexedDB',
      },
      updatedAt: now,
    },
  ];
}

export function createSeedPackages(now = Date.now()): EcosystemPackageRecord[] {
  return [
    {
      id: 'pkg_idea_basic',
      productId: 'idea_design',
      code: 'idea_basic',
      name: 'IDEA Basic',
      description:
        'Editor desain grafis penuh tanpa batas editing manual, lengkap dengan template, layer, dan ekspor.',
      priceIdr: 305000,
      durationDays: 90,
      durationLabel: '3 bulan',
      features: { ...BASIC_DESIGN_FEATURES },
      featureLabels: [
        'Full editor',
        'Template',
        'Text & Image editing',
        'Layer management',
        'Crop, Zoom & Rotation',
        'Background editing',
        'Basic remove background',
        'Project storage',
        'Export PNG & JPG',
      ],
      maxProjects: 50,
      storageLimitMb: 500,
      aiMonthlyQuota: 0,
      trialDays: 7,
      isActive: true,
      sortOrder: 1,
      updatedAt: now,
    },
    {
      id: 'pkg_idea_plus_assistant',
      productId: 'idea_design',
      code: 'idea_plus_assistant',
      name: 'IDEA Plus Asisten',
      description:
        'Semua fitur IDEA Basic ditambah Conversational Assistant, rekomendasi layout/warna, dan perintah chat ke editor.',
      priceIdr: 377000,
      durationDays: 90,
      durationLabel: '3 bulan',
      features: { ...PLUS_ASSISTANT_FEATURES },
      featureLabels: [
        'Semua fitur IDEA Basic',
        'Conversational Assistant',
        'Design & Revision guidance',
        'Template, Color & Layout suggestions',
        'Chat editor commands',
        'Writing assistance',
        'Conversation history',
      ],
      maxProjects: 150,
      storageLimitMb: 1500,
      aiMonthlyQuota: 150,
      trialDays: 7,
      isActive: true,
      sortOrder: 2,
      updatedAt: now,
    },
    {
      id: 'pkg_idea_plus_api',
      productId: 'idea_design',
      code: 'idea_plus_api',
      name: 'IDEA Plus Setting API',
      description:
        'Semua fitur Plus Asisten ditambah pengaturan AI API milik pengguna untuk generate gambar, background, dan variasi kreatif.',
      priceIdr: 477000,
      durationDays: 90,
      durationLabel: '3 bulan',
      features: { ...PLUS_API_FEATURES },
      featureLabels: [
        'Semua fitur Plus Asisten',
        'Pengaturan AI API milik pengguna',
        'Provider & Model selection',
        'Generate image & background',
        'AI image editing & enhancement',
        'Image variations',
      ],
      maxProjects: 500,
      storageLimitMb: 3000,
      aiMonthlyQuota: 1000,
      trialDays: 7,
      isActive: true,
      sortOrder: 3,
      updatedAt: now,
    },
  ];
}

export function createSeedAiProviders(now = Date.now()): EcosystemAiProviderRecord[] {
  return [
    {
      id: 'provider_gemini',
      name: 'Google Gemini',
      providerType: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com',
      defaultModel: 'gemini-2.5-flash',
      availableModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-image'],
      enabled: false,
      hasApiKey: false,
      maskedApiKey: '',
      encryptedApiKey: '',
      monthlyRequestLimit: 5000,
      requestsUsed: 0,
      lastTestStatus: 'untested',
      lastTestedAt: null,
      lastError: '',
      updatedAt: now,
    },
    {
      id: 'provider_openai',
      name: 'OpenAI',
      providerType: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'gpt-4o-mini',
      availableModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-image-1'],
      enabled: false,
      hasApiKey: false,
      maskedApiKey: '',
      encryptedApiKey: '',
      monthlyRequestLimit: 5000,
      requestsUsed: 0,
      lastTestStatus: 'untested',
      lastTestedAt: null,
      lastError: '',
      updatedAt: now,
    },
    {
      id: 'provider_anthropic',
      name: 'Anthropic Claude',
      providerType: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      defaultModel: 'claude-3-5-haiku-latest',
      availableModels: ['claude-3-5-haiku-latest', 'claude-3-7-sonnet-latest'],
      enabled: false,
      hasApiKey: false,
      maskedApiKey: '',
      encryptedApiKey: '',
      monthlyRequestLimit: 3000,
      requestsUsed: 0,
      lastTestStatus: 'untested',
      lastTestedAt: null,
      lastError: '',
      updatedAt: now,
    },
  ];
}

export function createSeedTemplates(now = Date.now()): DesignTemplateRecord[] {
  return [
    {
      id: 'tpl_promo_square_1',
      name: 'Promo Produk Minimalis 1:1',
      description: 'Template feed Instagram & WhatsApp katalog dengan fokus foto produk dan badge harga.',
      category: 'Promosi produk',
      platform: 'instagram',
      tier: 'free',
      isActive: true,
      dimensions: { width: 1080, height: 1080, aspectLabel: '1:1' },
      background: '#F8FAFC',
      fabricJson: {
        version: '6.0.0',
        background: '#F8FAFC',
        objects: [
          {
            type: 'rect',
            id: 'bg-accent',
            left: 0,
            top: 0,
            width: 1080,
            height: 360,
            fill: '#0F766E',
          },
          {
            type: 'textbox',
            id: 'headline',
            left: 72,
            top: 84,
            width: 936,
            text: 'PROMO SPESIAL HARI INI',
            fontSize: 64,
            fontWeight: 'bold',
            fill: '#FFFFFF',
            fontFamily: 'Plus Jakarta Sans',
          },
          {
            type: 'rect',
            id: 'product-placeholder',
            left: 190,
            top: 300,
            width: 700,
            height: 520,
            rx: 28,
            ry: 28,
            fill: '#FFFFFF',
            stroke: '#CBD5E1',
            strokeWidth: 2,
          },
          {
            type: 'textbox',
            id: 'cta-label',
            left: 240,
            top: 880,
            width: 600,
            text: 'Pesan Sekarang · Mulai Rp25.000',
            fontSize: 36,
            fontWeight: '600',
            textAlign: 'center',
            fill: '#0F172A',
            fontFamily: 'Plus Jakarta Sans',
          },
        ],
      },
      previewUrl: '',
      editableProperties: ['background', 'headline', 'product-placeholder', 'cta-label'],
      usageCount: 0,
      createdByUserId: 'system',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_story_promo_916',
      name: 'Flash Sale Story 9:16',
      description: 'Template vertikal untuk WhatsApp Status dan Instagram Story dengan area foto produk besar.',
      category: 'Poster',
      platform: 'whatsapp',
      tier: 'premium',
      isActive: true,
      dimensions: { width: 1080, height: 1920, aspectLabel: '9:16' },
      background: '#0F172A',
      fabricJson: {
        version: '6.0.0',
        background: '#0F172A',
        objects: [
          {
            type: 'textbox',
            id: 'headline',
            left: 80,
            top: 160,
            width: 920,
            text: 'FLASH SALE 24 JAM',
            fontSize: 82,
            fontWeight: 'bold',
            fill: '#34D399',
            fontFamily: 'Plus Jakarta Sans',
          },
          {
            type: 'rect',
            id: 'product-placeholder',
            left: 140,
            top: 440,
            width: 800,
            height: 860,
            rx: 36,
            ry: 36,
            fill: '#1E293B',
            stroke: '#334155',
            strokeWidth: 2,
          },
          {
            type: 'textbox',
            id: 'cta-label',
            left: 140,
            top: 1460,
            width: 800,
            text: 'Tap Link di Bio / Chat WA Sekarang',
            fontSize: 42,
            fontWeight: '600',
            textAlign: 'center',
            fill: '#FFFFFF',
            fontFamily: 'Plus Jakarta Sans',
          },
        ],
      },
      previewUrl: '',
      editableProperties: ['background', 'headline', 'product-placeholder', 'cta-label'],
      usageCount: 0,
      createdByUserId: 'system',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createDefaultEcosystemSettings(now = Date.now()): EcosystemSettingsRecord {
  return {
    id: 'default',
    ecosystemName: 'IDEA Ecosystem',
    allowedOrigins: [],
    defaultDesignStorageLimitMb: 500,
    defaultStudioStorageLimitMb: 1024,
    enableProductSelector: true,
    paymentMethods: [
      {
        id: 'eco_pay_bca',
        label: 'Transfer Bank BCA',
        type: 'bank_transfer',
        accountName: 'PT IDEA Digital Ekosistem',
        accountNumber: '1234 5678 90',
        instructions: 'Transfer sesuai nominal tagihan dan unggah bukti pembayaran.',
        enabled: true,
      },
      {
        id: 'eco_pay_qris',
        label: 'QRIS IDEA',
        type: 'qris',
        accountName: 'IDEA Ecosystem',
        accountNumber: 'QRIS-IDEA-OFFICIAL',
        instructions: 'Scan QRIS resmi IDEA melalui m-Banking atau e-Wallet.',
        enabled: true,
      },
    ],
    updatedAt: now,
  };
}

interface StoredDesignProjectEntry extends DesignProjectRecord {
  revisions?: DesignProjectRevisionSnapshot[];
}

interface StoredDesignAssetEntry extends DesignAssetRecord {
  dataBase64?: string;
}

interface EcosystemJsonStore {
  version: 1;
  products: EcosystemProductRecord[];
  packages: EcosystemPackageRecord[];
  subscriptions: EcosystemSubscriptionRecord[];
  payments: EcosystemPaymentRecord[];
  aiProviders: EcosystemAiProviderRecord[];
  userAiKeys: UserDesignAiKeyRecord[];
  designProjects: StoredDesignProjectEntry[];
  designTemplates: DesignTemplateRecord[];
  designAssets: StoredDesignAssetEntry[];
  auditLogs: EcosystemAuditLogRecord[];
  settings: EcosystemSettingsRecord;
}

let cachedJsonStore: EcosystemJsonStore | null = null;
let cachedJsonStorePath: string | null = null;
let pgSchemaInitializedPool: pg.Pool | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function createInitialJsonStore(): EcosystemJsonStore {
  const now = Date.now();
  return {
    version: 1,
    products: createSeedProducts(now),
    packages: createSeedPackages(now),
    subscriptions: [],
    payments: [],
    aiProviders: createSeedAiProviders(now),
    userAiKeys: [],
    designProjects: [],
    designTemplates: createSeedTemplates(now),
    designAssets: [],
    auditLogs: [],
    settings: createDefaultEcosystemSettings(now),
  };
}

export function resetEcosystemStoreCacheForTests(): void {
  cachedJsonStore = null;
  cachedJsonStorePath = null;
  pgSchemaInitializedPool = null;
}

async function getPgPoolIfReady(): Promise<pg.Pool | null> {
  const state = await getDbState();
  if (state.engine === 'postgresql' && state.connected && state.pool) {
    if (pgSchemaInitializedPool !== state.pool) {
      const ddl = await fs.readFile(SCHEMA_SQL_PATH, 'utf-8');
      await state.pool.query(ddl);
      await seedPostgresDefaultsIfEmpty(state.pool);
      pgSchemaInitializedPool = state.pool;
    }
    return state.pool;
  }
  return null;
}

async function seedPostgresDefaultsIfEmpty(pool: pg.Pool): Promise<void> {
  const now = Date.now();
  const prodRes = await pool.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM idea_eco_products');
  if (Number(prodRes.rows[0]?.cnt ?? 0) === 0) {
    for (const p of createSeedProducts(now)) {
      await pool.query(
        `INSERT INTO idea_eco_products (id, name, tagline, description, logo_url, frontend_url, status, modules_json, integration_config_json, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10) ON CONFLICT (id) DO NOTHING`,
        [
          p.id,
          p.name,
          p.tagline,
          p.description,
          p.logoUrl,
          p.frontendUrl,
          p.status,
          JSON.stringify(p.modules),
          JSON.stringify(p.integrationConfig),
          p.updatedAt,
        ]
      );
    }
  }

  const pkgRes = await pool.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM idea_eco_packages');
  if (Number(pkgRes.rows[0]?.cnt ?? 0) === 0) {
    for (const pkg of createSeedPackages(now)) {
      await pool.query(
        `INSERT INTO idea_eco_packages (id, product_id, code, name, description, price_idr, duration_days, duration_label, features_json, feature_labels_json, max_projects, storage_limit_mb, ai_monthly_quota, trial_days, is_active, sort_order, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT (id) DO NOTHING`,
        [
          pkg.id,
          pkg.productId,
          pkg.code,
          pkg.name,
          pkg.description,
          pkg.priceIdr,
          pkg.durationDays,
          pkg.durationLabel,
          JSON.stringify(pkg.features),
          JSON.stringify(pkg.featureLabels),
          pkg.maxProjects,
          pkg.storageLimitMb,
          pkg.aiMonthlyQuota,
          pkg.trialDays,
          pkg.isActive,
          pkg.sortOrder,
          pkg.updatedAt,
        ]
      );
    }
  }

  const aiRes = await pool.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM idea_eco_ai_providers');
  if (Number(aiRes.rows[0]?.cnt ?? 0) === 0) {
    for (const prov of createSeedAiProviders(now)) {
      await pool.query(
        `INSERT INTO idea_eco_ai_providers (id, name, provider_type, base_url, default_model, available_models_json, enabled, encrypted_api_key, masked_api_key, monthly_request_limit, requests_used, last_test_status, last_tested_at, last_error, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15) ON CONFLICT (id) DO NOTHING`,
        [
          prov.id,
          prov.name,
          prov.providerType,
          prov.baseUrl,
          prov.defaultModel,
          JSON.stringify(prov.availableModels),
          prov.enabled,
          prov.encryptedApiKey || '',
          prov.maskedApiKey || '',
          prov.monthlyRequestLimit,
          prov.requestsUsed,
          prov.lastTestStatus,
          prov.lastTestedAt,
          prov.lastError,
          prov.updatedAt,
        ]
      );
    }
  }

  const tplRes = await pool.query<{ cnt: string }>(
    'SELECT COUNT(*)::text AS cnt FROM idea_eco_design_templates'
  );
  if (Number(tplRes.rows[0]?.cnt ?? 0) === 0) {
    for (const tpl of createSeedTemplates(now)) {
      await pool.query(
        `INSERT INTO idea_eco_design_templates (id, name, description, category, platform, tier, is_active, dimensions_json, background, fabric_json, preview_url, editable_properties_json, usage_count, created_by_user_id, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10::jsonb,$11,$12::jsonb,$13,$14,$15,$16) ON CONFLICT (id) DO NOTHING`,
        [
          tpl.id,
          tpl.name,
          tpl.description,
          tpl.category,
          tpl.platform,
          tpl.tier,
          tpl.isActive,
          JSON.stringify(tpl.dimensions),
          tpl.background,
          JSON.stringify(tpl.fabricJson),
          tpl.previewUrl,
          JSON.stringify(tpl.editableProperties),
          tpl.usageCount,
          tpl.createdByUserId,
          tpl.createdAt,
          tpl.updatedAt,
        ]
      );
    }
  }

  const setRes = await pool.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM idea_eco_settings');
  if (Number(setRes.rows[0]?.cnt ?? 0) === 0) {
    const def = createDefaultEcosystemSettings(now);
    await pool.query(
      `INSERT INTO idea_eco_settings (id, ecosystem_name, allowed_origins_json, default_design_storage_limit_mb, default_studio_storage_limit_mb, enable_product_selector, payment_methods_json, updated_at)
       VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7::jsonb,$8) ON CONFLICT (id) DO NOTHING`,
      [
        def.id,
        def.ecosystemName,
        JSON.stringify(def.allowedOrigins),
        def.defaultDesignStorageLimitMb,
        def.defaultStudioStorageLimitMb,
        def.enableProductSelector,
        JSON.stringify(def.paymentMethods),
        def.updatedAt,
      ]
    );
  }
}

async function loadJsonStore(): Promise<EcosystemJsonStore> {
  const filePath = resolveJsonStorePath();
  if (cachedJsonStore && cachedJsonStorePath === filePath) {
    return cachedJsonStore;
  }
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<EcosystemJsonStore>;
    const defaults = createInitialJsonStore();
    cachedJsonStore = {
      version: 1,
      products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : defaults.products,
      packages: Array.isArray(parsed.packages) && parsed.packages.length > 0 ? parsed.packages : defaults.packages,
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      aiProviders:
        Array.isArray(parsed.aiProviders) && parsed.aiProviders.length > 0
          ? parsed.aiProviders
          : defaults.aiProviders,
      userAiKeys: Array.isArray(parsed.userAiKeys) ? parsed.userAiKeys : [],
      designProjects: Array.isArray(parsed.designProjects) ? parsed.designProjects : [],
      designTemplates:
        Array.isArray(parsed.designTemplates) && parsed.designTemplates.length > 0
          ? parsed.designTemplates
          : defaults.designTemplates,
      designAssets: Array.isArray(parsed.designAssets) ? parsed.designAssets : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      settings: parsed.settings
        ? { ...defaults.settings, ...parsed.settings }
        : defaults.settings,
    };
    cachedJsonStorePath = filePath;
    return cachedJsonStore;
  } catch {
    const fresh = createInitialJsonStore();
    cachedJsonStore = fresh;
    cachedJsonStorePath = filePath;
    await persistJsonStore(fresh);
    return fresh;
  }
}

async function persistJsonStore(store: EcosystemJsonStore): Promise<void> {
  const filePath = resolveJsonStorePath();
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
    await fs.rename(tmp, filePath);
  });
  await writeQueue;
}

// ============================================================
// Settings & Allowed Origins
// ============================================================

export async function getEcosystemSettings(): Promise<EcosystemSettingsRecord> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_settings WHERE id = $1 LIMIT 1', ['default']);
    const row = res.rows[0];
    if (row) {
      return {
        id: 'default',
        ecosystemName: String(row.ecosystem_name || 'IDEA Ecosystem'),
        allowedOrigins: Array.isArray(row.allowed_origins_json) ? row.allowed_origins_json : [],
        defaultDesignStorageLimitMb: Number(row.default_design_storage_limit_mb ?? 500),
        defaultStudioStorageLimitMb: Number(row.default_studio_storage_limit_mb ?? 1024),
        enableProductSelector: Boolean(row.enable_product_selector),
        paymentMethods: Array.isArray(row.payment_methods_json) ? row.payment_methods_json : [],
        updatedAt: Number(row.updated_at || Date.now()),
      };
    }
    return createDefaultEcosystemSettings();
  }
  const store = await loadJsonStore();
  return store.settings;
}

export async function saveEcosystemSettings(
  patch: Partial<Omit<EcosystemSettingsRecord, 'id' | 'updatedAt'>>
): Promise<EcosystemSettingsRecord> {
  const current = await getEcosystemSettings();
  const sanitizedOrigins = Array.isArray(patch.allowedOrigins)
    ? Array.from(
        new Set(
          patch.allowedOrigins
            .map((o) => normalizeAllowedOriginPattern(String(o)))
            .filter((o): o is string => Boolean(o))
        )
      )
    : current.allowedOrigins;

  const next: EcosystemSettingsRecord = {
    ...current,
    ...patch,
    id: 'default',
    allowedOrigins: sanitizedOrigins,
    updatedAt: Date.now(),
  };

  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_settings (id, ecosystem_name, allowed_origins_json, default_design_storage_limit_mb, default_studio_storage_limit_mb, enable_product_selector, payment_methods_json, updated_at)
       VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7::jsonb,$8)
       ON CONFLICT (id) DO UPDATE SET
         ecosystem_name = EXCLUDED.ecosystem_name,
         allowed_origins_json = EXCLUDED.allowed_origins_json,
         default_design_storage_limit_mb = EXCLUDED.default_design_storage_limit_mb,
         default_studio_storage_limit_mb = EXCLUDED.default_studio_storage_limit_mb,
         enable_product_selector = EXCLUDED.enable_product_selector,
         payment_methods_json = EXCLUDED.payment_methods_json,
         updated_at = EXCLUDED.updated_at`,
      [
        next.id,
        next.ecosystemName,
        JSON.stringify(next.allowedOrigins),
        next.defaultDesignStorageLimitMb,
        next.defaultStudioStorageLimitMb,
        next.enableProductSelector,
        JSON.stringify(next.paymentMethods),
        next.updatedAt,
      ]
    );
    return next;
  }

  const store = await loadJsonStore();
  store.settings = next;
  await persistJsonStore(store);
  return next;
}

// ============================================================
// Products
// ============================================================

export async function listEcosystemProducts(): Promise<EcosystemProductRecord[]> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_products ORDER BY id ASC');
    return res.rows.map((r) => ({
      id: r.id as EcosystemProductId,
      name: String(r.name),
      tagline: String(r.tagline || ''),
      description: String(r.description || ''),
      logoUrl: String(r.logo_url || ''),
      frontendUrl: String(r.frontend_url || ''),
      status: (r.status || 'active') as EcosystemProductRecord['status'],
      modules: Array.isArray(r.modules_json) ? r.modules_json : [],
      integrationConfig: (r.integration_config_json || {}) as Record<string, unknown>,
      updatedAt: Number(r.updated_at || Date.now()),
    }));
  }
  const store = await loadJsonStore();
  return store.products;
}

export async function updateEcosystemProduct(
  productId: EcosystemProductId,
  patch: Partial<Omit<EcosystemProductRecord, 'id' | 'updatedAt'>>
): Promise<EcosystemProductRecord | null> {
  const products = await listEcosystemProducts();
  const existing = products.find((p) => p.id === productId);
  if (!existing) return null;
  const next: EcosystemProductRecord = {
    ...existing,
    ...patch,
    id: productId,
    updatedAt: Date.now(),
  };

  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `UPDATE idea_eco_products
       SET name=$2, tagline=$3, description=$4, logo_url=$5, frontend_url=$6, status=$7, modules_json=$8::jsonb, integration_config_json=$9::jsonb, updated_at=$10
       WHERE id=$1`,
      [
        next.id,
        next.name,
        next.tagline,
        next.description,
        next.logoUrl,
        next.frontendUrl,
        next.status,
        JSON.stringify(next.modules),
        JSON.stringify(next.integrationConfig),
        next.updatedAt,
      ]
    );
    return next;
  }

  const store = await loadJsonStore();
  store.products = store.products.map((p) => (p.id === productId ? next : p));
  await persistJsonStore(store);
  return next;
}

// ============================================================
// Packages
// ============================================================

export async function listEcosystemPackages(
  productId?: EcosystemProductId
): Promise<EcosystemPackageRecord[]> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = productId
      ? await pool.query(
          'SELECT * FROM idea_eco_packages WHERE product_id = $1 ORDER BY sort_order ASC, price_idr ASC',
          [productId]
        )
      : await pool.query('SELECT * FROM idea_eco_packages ORDER BY product_id ASC, sort_order ASC');
    return res.rows.map((r) => ({
      id: String(r.id),
      productId: r.product_id as EcosystemProductId,
      code: String(r.code),
      name: String(r.name),
      description: String(r.description || ''),
      priceIdr: Number(r.price_idr || 0),
      durationDays: Number(r.duration_days || 90),
      durationLabel: String(r.duration_label || '3 bulan'),
      features: { ...BASIC_DESIGN_FEATURES, ...(r.features_json || {}) },
      featureLabels: Array.isArray(r.feature_labels_json) ? r.feature_labels_json : [],
      maxProjects: Number(r.max_projects || 50),
      storageLimitMb: Number(r.storage_limit_mb || 500),
      aiMonthlyQuota: Number(r.ai_monthly_quota || 0),
      trialDays: Number(r.trial_days || 0),
      isActive: Boolean(r.is_active),
      sortOrder: Number(r.sort_order || 1),
      updatedAt: Number(r.updated_at || Date.now()),
    }));
  }
  const store = await loadJsonStore();
  const list = productId
    ? store.packages.filter((p) => p.productId === productId)
    : store.packages;
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getEcosystemPackageById(id: string): Promise<EcosystemPackageRecord | null> {
  const all = await listEcosystemPackages();
  return all.find((p) => p.id === id || p.code === id) ?? null;
}

export async function upsertEcosystemPackage(
  pkg: EcosystemPackageRecord
): Promise<EcosystemPackageRecord> {
  const next: EcosystemPackageRecord = { ...pkg, updatedAt: Date.now() };
  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_packages (id, product_id, code, name, description, price_idr, duration_days, duration_label, features_json, feature_labels_json, max_projects, storage_limit_mb, ai_monthly_quota, trial_days, is_active, sort_order, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12,$13,$14,$15,$16,$17)
       ON CONFLICT (id) DO UPDATE SET
         product_id=EXCLUDED.product_id, code=EXCLUDED.code, name=EXCLUDED.name, description=EXCLUDED.description,
         price_idr=EXCLUDED.price_idr, duration_days=EXCLUDED.duration_days, duration_label=EXCLUDED.duration_label,
         features_json=EXCLUDED.features_json, feature_labels_json=EXCLUDED.feature_labels_json,
         max_projects=EXCLUDED.max_projects, storage_limit_mb=EXCLUDED.storage_limit_mb,
         ai_monthly_quota=EXCLUDED.ai_monthly_quota, trial_days=EXCLUDED.trial_days,
         is_active=EXCLUDED.is_active, sort_order=EXCLUDED.sort_order, updated_at=EXCLUDED.updated_at`,
      [
        next.id,
        next.productId,
        next.code,
        next.name,
        next.description,
        next.priceIdr,
        next.durationDays,
        next.durationLabel,
        JSON.stringify(next.features),
        JSON.stringify(next.featureLabels),
        next.maxProjects,
        next.storageLimitMb,
        next.aiMonthlyQuota,
        next.trialDays,
        next.isActive,
        next.sortOrder,
        next.updatedAt,
      ]
    );
    return next;
  }
  const store = await loadJsonStore();
  const idx = store.packages.findIndex((p) => p.id === next.id);
  if (idx >= 0) store.packages[idx] = next;
  else store.packages.push(next);
  await persistJsonStore(store);
  return next;
}

export async function deleteEcosystemPackage(id: string): Promise<boolean> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query('DELETE FROM idea_eco_packages WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }
  const store = await loadJsonStore();
  const before = store.packages.length;
  store.packages = store.packages.filter((p) => p.id !== id);
  if (store.packages.length !== before) {
    await persistJsonStore(store);
    return true;
  }
  return false;
}

// ============================================================
// Subscriptions & Effective Design Entitlements
// ============================================================

export async function listEcosystemSubscriptions(filters?: {
  userId?: string;
  productId?: EcosystemProductId;
  status?: EcosystemSubscriptionStatus;
}): Promise<EcosystemSubscriptionRecord[]> {
  const pool = await getPgPoolIfReady();
  let rows: EcosystemSubscriptionRecord[];
  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_subscriptions ORDER BY updated_at DESC');
    rows = res.rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      productId: r.product_id as EcosystemProductId,
      packageId: String(r.package_id),
      packageCode: String(r.package_code),
      packageName: String(r.package_name),
      status: r.status as EcosystemSubscriptionStatus,
      startsAt: Number(r.starts_at),
      expiresAt: Number(r.expires_at),
      graceEndsAt: r.grace_ends_at !== null ? Number(r.grace_ends_at) : null,
      customAccess: (r.custom_access_json || null) as Partial<EcosystemPackageFeatures> | null,
      customStorageLimitMb:
        r.custom_storage_limit_mb !== null ? Number(r.custom_storage_limit_mb) : null,
      notes: String(r.notes || ''),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }));
  } else {
    const store = await loadJsonStore();
    rows = [...store.subscriptions].sort((a, b) => b.updatedAt - a.updatedAt);
  }

  return rows.filter((s) => {
    if (filters?.userId && s.userId !== filters.userId) return false;
    if (filters?.productId && s.productId !== filters.productId) return false;
    if (filters?.status && s.status !== filters.status) return false;
    return true;
  });
}

export async function upsertEcosystemSubscription(
  sub: EcosystemSubscriptionRecord
): Promise<EcosystemSubscriptionRecord> {
  const next: EcosystemSubscriptionRecord = { ...sub, updatedAt: Date.now() };
  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_subscriptions (id, user_id, product_id, package_id, package_code, package_name, status, starts_at, expires_at, grace_ends_at, custom_access_json, custom_storage_limit_mb, notes, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15)
       ON CONFLICT (id) DO UPDATE SET
         package_id=EXCLUDED.package_id, package_code=EXCLUDED.package_code, package_name=EXCLUDED.package_name,
         status=EXCLUDED.status, starts_at=EXCLUDED.starts_at, expires_at=EXCLUDED.expires_at,
         grace_ends_at=EXCLUDED.grace_ends_at, custom_access_json=EXCLUDED.custom_access_json,
         custom_storage_limit_mb=EXCLUDED.custom_storage_limit_mb, notes=EXCLUDED.notes, updated_at=EXCLUDED.updated_at`,
      [
        next.id,
        next.userId,
        next.productId,
        next.packageId,
        next.packageCode,
        next.packageName,
        next.status,
        next.startsAt,
        next.expiresAt,
        next.graceEndsAt,
        next.customAccess ? JSON.stringify(next.customAccess) : null,
        next.customStorageLimitMb,
        next.notes,
        next.createdAt,
        next.updatedAt,
      ]
    );
    return next;
  }

  const store = await loadJsonStore();
  const idx = store.subscriptions.findIndex((s) => s.id === next.id);
  if (idx >= 0) store.subscriptions[idx] = next;
  else store.subscriptions.push(next);
  await persistJsonStore(store);
  return next;
}

export async function resolveEffectiveDesignEntitlements(
  userId: string,
  isSuperAdmin: boolean
): Promise<{
  enabled: boolean;
  subscription: EcosystemSubscriptionRecord | null;
  effectivePackage: {
    id: string;
    code: string;
    name: string;
    status: EcosystemSubscriptionStatus | 'none';
    features: EcosystemPackageFeatures;
    maxProjects: number;
    storageLimitMb: number;
    aiMonthlyQuota: number;
  };
}> {
  const subs = await listEcosystemSubscriptions({ userId, productId: 'idea_design' });
  const latest = subs[0] ?? null;
  const packages = await listEcosystemPackages('idea_design');
  const now = Date.now();

  if (isSuperAdmin && !latest) {
    const topPkg = packages.find((p) => p.code === 'idea_plus_api') ?? packages[packages.length - 1];
    return {
      enabled: true,
      subscription: null,
      effectivePackage: {
        id: topPkg?.id || 'pkg_idea_plus_api',
        code: topPkg?.code || 'idea_plus_api',
        name: topPkg ? `${topPkg.name} (Super Admin)` : 'IDEA Plus Setting API (Super Admin)',
        status: 'active',
        features: { ...PLUS_API_FEATURES },
        maxProjects: topPkg?.maxProjects ?? 500,
        storageLimitMb: topPkg?.storageLimitMb ?? 3000,
        aiMonthlyQuota: topPkg?.aiMonthlyQuota ?? 1000,
      },
    };
  }

  if (!latest) {
    return {
      enabled: false,
      subscription: null,
      effectivePackage: {
        id: 'none',
        code: 'none',
        name: 'Belum Berlangganan',
        status: 'none',
        features: { ...NO_DESIGN_FEATURES },
        maxProjects: 0,
        storageLimitMb: 0,
        aiMonthlyQuota: 0,
      },
    };
  }

  const pkg = packages.find((p) => p.id === latest.packageId || p.code === latest.packageCode);
  const inGrace = Boolean(latest.graceEndsAt && latest.graceEndsAt >= now);
  const isTimeValid = latest.expiresAt >= now || inGrace;
  const effectiveStatus: EcosystemSubscriptionStatus =
    (latest.status === 'active' || latest.status === 'trial') && !isTimeValid
      ? 'expired'
      : latest.status;
  const hasActiveEntitlement = effectiveStatus === 'active' || effectiveStatus === 'trial';

  const baseFeatures = hasActiveEntitlement
    ? pkg?.features ?? BASIC_DESIGN_FEATURES
    : NO_DESIGN_FEATURES;

  const mergedFeatures: EcosystemPackageFeatures = {
    ...baseFeatures,
    ...(hasActiveEntitlement && latest.customAccess ? latest.customAccess : {}),
  };

  return {
    enabled: hasActiveEntitlement,
    subscription: { ...latest, status: effectiveStatus },
    effectivePackage: {
      id: pkg?.id ?? latest.packageId,
      code: pkg?.code ?? latest.packageCode,
      name: pkg?.name ?? latest.packageName,
      status: effectiveStatus,
      features: mergedFeatures,
      maxProjects: hasActiveEntitlement ? pkg?.maxProjects ?? 50 : 0,
      storageLimitMb: hasActiveEntitlement
        ? latest.customStorageLimitMb ?? pkg?.storageLimitMb ?? 500
        : 0,
      aiMonthlyQuota: hasActiveEntitlement ? pkg?.aiMonthlyQuota ?? 0 : 0,
    },
  };
}

// ============================================================
// Payments
// ============================================================

export async function listEcosystemPayments(filters?: {
  userId?: string;
  productId?: EcosystemProductId;
  status?: EcosystemPaymentRecord['status'];
}): Promise<EcosystemPaymentRecord[]> {
  const pool = await getPgPoolIfReady();
  let rows: EcosystemPaymentRecord[];
  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_payments ORDER BY created_at DESC');
    rows = res.rows.map((r) => ({
      id: String(r.id),
      invoiceCode: String(r.invoice_code),
      userId: String(r.user_id),
      userEmail: String(r.user_email || ''),
      userName: String(r.user_name || ''),
      productId: r.product_id as EcosystemProductId,
      packageId: String(r.package_id),
      packageName: String(r.package_name),
      subscriptionId: r.subscription_id ? String(r.subscription_id) : null,
      amountIdr: Number(r.amount_idr || 0),
      currency: 'IDR',
      paymentMethod: String(r.payment_method || 'bank_transfer'),
      status: r.status as EcosystemPaymentRecord['status'],
      proofUrl: String(r.proof_url || ''),
      referenceNote: String(r.reference_note || ''),
      reconciled: Boolean(r.reconciled),
      reconciledAt: r.reconciled_at !== null ? Number(r.reconciled_at) : null,
      reconciledBy: r.reconciled_by ? String(r.reconciled_by) : null,
      paidAt: r.paid_at !== null ? Number(r.paid_at) : null,
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }));
  } else {
    const store = await loadJsonStore();
    rows = [...store.payments].sort((a, b) => b.createdAt - a.createdAt);
  }

  return rows.filter((p) => {
    if (filters?.userId && p.userId !== filters.userId) return false;
    if (filters?.productId && p.productId !== filters.productId) return false;
    if (filters?.status && p.status !== filters.status) return false;
    return true;
  });
}

export async function upsertEcosystemPayment(
  payment: EcosystemPaymentRecord
): Promise<EcosystemPaymentRecord> {
  const next: EcosystemPaymentRecord = { ...payment, updatedAt: Date.now() };
  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_payments (id, invoice_code, user_id, user_email, user_name, product_id, package_id, package_name, subscription_id, amount_idr, currency, payment_method, status, proof_url, reference_note, reconciled, reconciled_at, reconciled_by, paid_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       ON CONFLICT (id) DO UPDATE SET
         subscription_id=EXCLUDED.subscription_id, payment_method=EXCLUDED.payment_method,
         status=EXCLUDED.status, proof_url=EXCLUDED.proof_url, reference_note=EXCLUDED.reference_note,
         reconciled=EXCLUDED.reconciled, reconciled_at=EXCLUDED.reconciled_at, reconciled_by=EXCLUDED.reconciled_by,
         paid_at=EXCLUDED.paid_at, updated_at=EXCLUDED.updated_at`,
      [
        next.id,
        next.invoiceCode,
        next.userId,
        next.userEmail,
        next.userName,
        next.productId,
        next.packageId,
        next.packageName,
        next.subscriptionId,
        next.amountIdr,
        next.currency,
        next.paymentMethod,
        next.status,
        next.proofUrl,
        next.referenceNote,
        next.reconciled,
        next.reconciledAt,
        next.reconciledBy,
        next.paidAt,
        next.createdAt,
        next.updatedAt,
      ]
    );
    return next;
  }

  const store = await loadJsonStore();
  const idx = store.payments.findIndex((p) => p.id === next.id);
  if (idx >= 0) store.payments[idx] = next;
  else store.payments.push(next);
  await persistJsonStore(store);
  return next;
}

// ============================================================
// Platform AI Providers & User BYO AI Keys (Encrypted Vault)
// ============================================================

export function stripEncryptedField<T extends { encryptedApiKey?: string }>(
  item: T
): Omit<T, 'encryptedApiKey'> {
  const { encryptedApiKey: _omit, ...safe } = item;
  return safe;
}

export async function listAiProvidersInternal(): Promise<EcosystemAiProviderRecord[]> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_ai_providers ORDER BY id ASC');
    return res.rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      providerType: r.provider_type as EcosystemAiProviderRecord['providerType'],
      baseUrl: String(r.base_url),
      defaultModel: String(r.default_model),
      availableModels: Array.isArray(r.available_models_json) ? r.available_models_json : [],
      enabled: Boolean(r.enabled),
      hasApiKey: Boolean(r.encrypted_api_key),
      maskedApiKey: String(r.masked_api_key || ''),
      encryptedApiKey: String(r.encrypted_api_key || ''),
      monthlyRequestLimit: Number(r.monthly_request_limit || 1000),
      requestsUsed: Number(r.requests_used || 0),
      lastTestStatus: (r.last_test_status || 'untested') as EcosystemAiProviderRecord['lastTestStatus'],
      lastTestedAt: r.last_tested_at !== null ? Number(r.last_tested_at) : null,
      lastError: String(r.last_error || ''),
      updatedAt: Number(r.updated_at || Date.now()),
    }));
  }
  const store = await loadJsonStore();
  return store.aiProviders;
}

export async function upsertAiProviderInternal(
  provider: EcosystemAiProviderRecord
): Promise<EcosystemAiProviderRecord> {
  const next: EcosystemAiProviderRecord = {
    ...provider,
    hasApiKey: Boolean(provider.encryptedApiKey),
    updatedAt: Date.now(),
  };
  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_ai_providers (id, name, provider_type, base_url, default_model, available_models_json, enabled, encrypted_api_key, masked_api_key, monthly_request_limit, requests_used, last_test_status, last_tested_at, last_error, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       ON CONFLICT (id) DO UPDATE SET
         name=EXCLUDED.name, provider_type=EXCLUDED.provider_type, base_url=EXCLUDED.base_url,
         default_model=EXCLUDED.default_model, available_models_json=EXCLUDED.available_models_json,
         enabled=EXCLUDED.enabled, encrypted_api_key=EXCLUDED.encrypted_api_key, masked_api_key=EXCLUDED.masked_api_key,
         monthly_request_limit=EXCLUDED.monthly_request_limit, requests_used=EXCLUDED.requests_used,
         last_test_status=EXCLUDED.last_test_status, last_tested_at=EXCLUDED.last_tested_at,
         last_error=EXCLUDED.last_error, updated_at=EXCLUDED.updated_at`,
      [
        next.id,
        next.name,
        next.providerType,
        next.baseUrl,
        next.defaultModel,
        JSON.stringify(next.availableModels),
        next.enabled,
        next.encryptedApiKey || '',
        next.maskedApiKey || '',
        next.monthlyRequestLimit,
        next.requestsUsed,
        next.lastTestStatus,
        next.lastTestedAt,
        next.lastError,
        next.updatedAt,
      ]
    );
    return next;
  }

  const store = await loadJsonStore();
  const idx = store.aiProviders.findIndex((p) => p.id === next.id);
  if (idx >= 0) store.aiProviders[idx] = next;
  else store.aiProviders.push(next);
  await persistJsonStore(store);
  return next;
}

export async function deleteAiProvider(id: string): Promise<boolean> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query('DELETE FROM idea_eco_ai_providers WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }
  const store = await loadJsonStore();
  const before = store.aiProviders.length;
  store.aiProviders = store.aiProviders.filter((p) => p.id !== id);
  if (store.aiProviders.length !== before) {
    await persistJsonStore(store);
    return true;
  }
  return false;
}

export async function listUserAiKeysInternal(userId?: string): Promise<UserDesignAiKeyRecord[]> {
  const pool = await getPgPoolIfReady();
  let rows: UserDesignAiKeyRecord[];
  if (pool) {
    const res = userId
      ? await pool.query(
          'SELECT * FROM idea_eco_user_ai_keys WHERE user_id = $1 ORDER BY updated_at DESC',
          [userId]
        )
      : await pool.query('SELECT * FROM idea_eco_user_ai_keys ORDER BY updated_at DESC');
    rows = res.rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      providerType: r.provider_type as UserDesignAiKeyRecord['providerType'],
      label: String(r.label),
      baseUrl: String(r.base_url),
      model: String(r.model),
      enabled: Boolean(r.enabled),
      maskedApiKey: String(r.masked_api_key || ''),
      encryptedApiKey: String(r.encrypted_api_key || ''),
      lastTestStatus: (r.last_test_status || 'untested') as UserDesignAiKeyRecord['lastTestStatus'],
      lastTestedAt: r.last_tested_at !== null ? Number(r.last_tested_at) : null,
      lastError: String(r.last_error || ''),
      requestsUsed: Number(r.requests_used || 0),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }));
  } else {
    const store = await loadJsonStore();
    rows = userId
      ? store.userAiKeys.filter((k) => k.userId === userId)
      : [...store.userAiKeys];
    rows.sort((a, b) => b.updatedAt - a.updatedAt);
  }
  return rows;
}

export async function upsertUserAiKeyInternal(
  record: UserDesignAiKeyRecord
): Promise<UserDesignAiKeyRecord> {
  const next: UserDesignAiKeyRecord = { ...record, updatedAt: Date.now() };
  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_user_ai_keys (id, user_id, provider_type, label, base_url, model, enabled, encrypted_api_key, masked_api_key, last_test_status, last_tested_at, last_error, requests_used, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       ON CONFLICT (id) DO UPDATE SET
         provider_type=EXCLUDED.provider_type, label=EXCLUDED.label, base_url=EXCLUDED.base_url,
         model=EXCLUDED.model, enabled=EXCLUDED.enabled, encrypted_api_key=EXCLUDED.encrypted_api_key,
         masked_api_key=EXCLUDED.masked_api_key, last_test_status=EXCLUDED.last_test_status,
         last_tested_at=EXCLUDED.last_tested_at, last_error=EXCLUDED.last_error,
         requests_used=EXCLUDED.requests_used, updated_at=EXCLUDED.updated_at`,
      [
        next.id,
        next.userId,
        next.providerType,
        next.label,
        next.baseUrl,
        next.model,
        next.enabled,
        next.encryptedApiKey || '',
        next.maskedApiKey,
        next.lastTestStatus,
        next.lastTestedAt,
        next.lastError,
        next.requestsUsed,
        next.createdAt,
        next.updatedAt,
      ]
    );
    return next;
  }

  const store = await loadJsonStore();
  const idx = store.userAiKeys.findIndex((k) => k.id === next.id);
  if (idx >= 0) store.userAiKeys[idx] = next;
  else store.userAiKeys.push(next);
  await persistJsonStore(store);
  return next;
}

export async function deleteUserAiKey(userId: string, keyId: string): Promise<boolean> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query(
      'DELETE FROM idea_eco_user_ai_keys WHERE id = $1 AND user_id = $2',
      [keyId, userId]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const store = await loadJsonStore();
  const before = store.userAiKeys.length;
  store.userAiKeys = store.userAiKeys.filter((k) => !(k.id === keyId && k.userId === userId));
  if (store.userAiKeys.length !== before) {
    await persistJsonStore(store);
    return true;
  }
  return false;
}

// ============================================================
// IDEA Design Projects (Strictly User-Scoped & Isolated from IDEA Studio)
// ============================================================

export async function listDesignProjects(ownerUserId?: string): Promise<DesignProjectRecord[]> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = ownerUserId
      ? await pool.query(
          'SELECT * FROM idea_eco_design_projects WHERE owner_user_id = $1 ORDER BY updated_at DESC',
          [ownerUserId]
        )
      : await pool.query('SELECT * FROM idea_eco_design_projects ORDER BY updated_at DESC');
    return res.rows.map((r) => ({
      id: String(r.id),
      ownerUserId: String(r.owner_user_id),
      title: String(r.title),
      platform: r.platform as DesignProjectRecord['platform'],
      designType: String(r.design_type || 'Promosi produk'),
      dimensions: r.dimensions_json as DesignProjectRecord['dimensions'],
      fabricJson: (r.fabric_json || {}) as Record<string, unknown>,
      thumbnailDataUrl: String(r.thumbnail_data_url || ''),
      sourceTemplateId: r.source_template_id ? String(r.source_template_id) : null,
      pinterestRefs: Array.isArray(r.pinterest_refs_json) ? r.pinterest_refs_json : [],
      assistantHistory: Array.isArray(r.assistant_history_json) ? r.assistant_history_json : [],
      revision: Number(r.revision || 1),
      lastAutosavedAt: Number(r.last_autosaved_at || r.updated_at),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }));
  }
  const store = await loadJsonStore();
  const list = ownerUserId
    ? store.designProjects.filter((p) => p.ownerUserId === ownerUserId)
    : store.designProjects;
  return [...list]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map(({ revisions: _rev, ...rest }) => rest);
}

export async function getDesignProjectWithRevisions(
  projectId: string
): Promise<{ project: DesignProjectRecord; revisions: DesignProjectRevisionSnapshot[] } | null> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_design_projects WHERE id = $1 LIMIT 1', [
      projectId,
    ]);
    const r = res.rows[0];
    if (!r) return null;
    const project: DesignProjectRecord = {
      id: String(r.id),
      ownerUserId: String(r.owner_user_id),
      title: String(r.title),
      platform: r.platform as DesignProjectRecord['platform'],
      designType: String(r.design_type || 'Promosi produk'),
      dimensions: r.dimensions_json as DesignProjectRecord['dimensions'],
      fabricJson: (r.fabric_json || {}) as Record<string, unknown>,
      thumbnailDataUrl: String(r.thumbnail_data_url || ''),
      sourceTemplateId: r.source_template_id ? String(r.source_template_id) : null,
      pinterestRefs: Array.isArray(r.pinterest_refs_json) ? r.pinterest_refs_json : [],
      assistantHistory: Array.isArray(r.assistant_history_json) ? r.assistant_history_json : [],
      revision: Number(r.revision || 1),
      lastAutosavedAt: Number(r.last_autosaved_at || r.updated_at),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    };
    const revisions = Array.isArray(r.revisions_json)
      ? (r.revisions_json as DesignProjectRevisionSnapshot[])
      : [];
    return { project, revisions };
  }
  const store = await loadJsonStore();
  const found = store.designProjects.find((p) => p.id === projectId);
  if (!found) return null;
  const { revisions = [], ...project } = found;
  return { project, revisions };
}

export async function upsertDesignProject(
  project: DesignProjectRecord,
  revisions?: DesignProjectRevisionSnapshot[]
): Promise<DesignProjectRecord> {
  const next: DesignProjectRecord = { ...project, updatedAt: Date.now() };
  const existing = await getDesignProjectWithRevisions(project.id);
  const nextRevisions = (revisions ?? existing?.revisions ?? []).slice(-15);

  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_design_projects (id, owner_user_id, title, platform, design_type, dimensions_json, fabric_json, thumbnail_data_url, source_template_id, pinterest_refs_json, assistant_history_json, revisions_json, revision, last_autosaved_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$9,$10::jsonb,$11::jsonb,$12::jsonb,$13,$14,$15,$16)
       ON CONFLICT (id) DO UPDATE SET
         title=EXCLUDED.title, platform=EXCLUDED.platform, design_type=EXCLUDED.design_type,
         dimensions_json=EXCLUDED.dimensions_json, fabric_json=EXCLUDED.fabric_json,
         thumbnail_data_url=EXCLUDED.thumbnail_data_url, pinterest_refs_json=EXCLUDED.pinterest_refs_json,
         assistant_history_json=EXCLUDED.assistant_history_json, revisions_json=EXCLUDED.revisions_json,
         revision=EXCLUDED.revision, last_autosaved_at=EXCLUDED.last_autosaved_at, updated_at=EXCLUDED.updated_at`,
      [
        next.id,
        next.ownerUserId,
        next.title,
        next.platform,
        next.designType,
        JSON.stringify(next.dimensions),
        JSON.stringify(next.fabricJson),
        next.thumbnailDataUrl,
        next.sourceTemplateId,
        JSON.stringify(next.pinterestRefs),
        JSON.stringify(next.assistantHistory),
        JSON.stringify(nextRevisions),
        next.revision,
        next.lastAutosavedAt,
        next.createdAt,
        next.updatedAt,
      ]
    );
    return next;
  }

  const store = await loadJsonStore();
  const entry: StoredDesignProjectEntry = { ...next, revisions: nextRevisions };
  const idx = store.designProjects.findIndex((p) => p.id === next.id);
  if (idx >= 0) store.designProjects[idx] = entry;
  else store.designProjects.push(entry);
  await persistJsonStore(store);
  return next;
}

export async function deleteDesignProject(projectId: string, ownerUserId: string): Promise<boolean> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query(
      'DELETE FROM idea_eco_design_projects WHERE id = $1 AND owner_user_id = $2',
      [projectId, ownerUserId]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const store = await loadJsonStore();
  const before = store.designProjects.length;
  store.designProjects = store.designProjects.filter(
    (p) => !(p.id === projectId && p.ownerUserId === ownerUserId)
  );
  if (store.designProjects.length !== before) {
    await persistJsonStore(store);
    return true;
  }
  return false;
}

// ============================================================
// IDEA Design Templates (Superadmin Template Engine)
// ============================================================

export async function listDesignTemplates(opts?: {
  activeOnly?: boolean;
  tier?: 'free' | 'premium';
  category?: string;
  platform?: string;
}): Promise<DesignTemplateRecord[]> {
  const pool = await getPgPoolIfReady();
  let rows: DesignTemplateRecord[];
  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_design_templates ORDER BY updated_at DESC');
    rows = res.rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      description: String(r.description || ''),
      category: String(r.category || 'Promosi produk'),
      platform: r.platform as DesignTemplateRecord['platform'],
      tier: (r.tier === 'premium' ? 'premium' : 'free') as 'free' | 'premium',
      isActive: Boolean(r.is_active),
      dimensions: r.dimensions_json as DesignTemplateRecord['dimensions'],
      background: String(r.background || '#FFFFFF'),
      fabricJson: (r.fabric_json || {}) as Record<string, unknown>,
      previewUrl: String(r.preview_url || ''),
      editableProperties: Array.isArray(r.editable_properties_json)
        ? r.editable_properties_json
        : [],
      usageCount: Number(r.usage_count || 0),
      createdByUserId: String(r.created_by_user_id || 'system'),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }));
  } else {
    const store = await loadJsonStore();
    rows = [...store.designTemplates].sort((a, b) => b.updatedAt - a.updatedAt);
  }

  return rows.filter((t) => {
    if (opts?.activeOnly && !t.isActive) return false;
    if (opts?.tier && t.tier !== opts.tier) return false;
    if (opts?.category && t.category.toLowerCase() !== opts.category.toLowerCase()) return false;
    if (opts?.platform && t.platform !== opts.platform) return false;
    return true;
  });
}

export async function getDesignTemplateById(id: string): Promise<DesignTemplateRecord | null> {
  const all = await listDesignTemplates();
  return all.find((t) => t.id === id) ?? null;
}

export async function upsertDesignTemplate(
  tpl: DesignTemplateRecord
): Promise<DesignTemplateRecord> {
  const next: DesignTemplateRecord = { ...tpl, updatedAt: Date.now() };
  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_design_templates (id, name, description, category, platform, tier, is_active, dimensions_json, background, fabric_json, preview_url, editable_properties_json, usage_count, created_by_user_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10::jsonb,$11,$12::jsonb,$13,$14,$15,$16)
       ON CONFLICT (id) DO UPDATE SET
         name=EXCLUDED.name, description=EXCLUDED.description, category=EXCLUDED.category,
         platform=EXCLUDED.platform, tier=EXCLUDED.tier, is_active=EXCLUDED.is_active,
         dimensions_json=EXCLUDED.dimensions_json, background=EXCLUDED.background,
         fabric_json=EXCLUDED.fabric_json, preview_url=EXCLUDED.preview_url,
         editable_properties_json=EXCLUDED.editable_properties_json,
         usage_count=EXCLUDED.usage_count, updated_at=EXCLUDED.updated_at`,
      [
        next.id,
        next.name,
        next.description,
        next.category,
        next.platform,
        next.tier,
        next.isActive,
        JSON.stringify(next.dimensions),
        next.background,
        JSON.stringify(next.fabricJson),
        next.previewUrl,
        JSON.stringify(next.editableProperties),
        next.usageCount,
        next.createdByUserId,
        next.createdAt,
        next.updatedAt,
      ]
    );
    return next;
  }
  const store = await loadJsonStore();
  const idx = store.designTemplates.findIndex((t) => t.id === next.id);
  if (idx >= 0) store.designTemplates[idx] = next;
  else store.designTemplates.push(next);
  await persistJsonStore(store);
  return next;
}

export async function deleteDesignTemplate(id: string): Promise<boolean> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query('DELETE FROM idea_eco_design_templates WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }
  const store = await loadJsonStore();
  const before = store.designTemplates.length;
  store.designTemplates = store.designTemplates.filter((t) => t.id !== id);
  if (store.designTemplates.length !== before) {
    await persistJsonStore(store);
    return true;
  }
  return false;
}

// ============================================================
// Design Assets (Magic-Byte Validated, Quota-Enforced, Path-Confined)
// ============================================================

export function detectImageMimeFromMagicBytes(buf: Buffer): 'image/webp' | 'image/png' | 'image/jpeg' | null {
  if (buf.length < 12) return null;
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  return null;
}

function safeAssetFilePath(filename: string): string {
  const assetsDir = resolveAssetsDir();
  const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeName || safeName !== filename) {
    throw new Error('Invalid asset filename.');
  }
  const resolved = path.resolve(assetsDir, safeName);
  if (!resolved.startsWith(assetsDir + path.sep)) {
    throw new Error('Path traversal rejected.');
  }
  return resolved;
}

export async function listDesignAssets(ownerUserId?: string): Promise<DesignAssetRecord[]> {
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = ownerUserId
      ? await pool.query(
          'SELECT id, owner_user_id, product_id, project_id, filename, original_name, mime_type, size_bytes, sha256, status, created_at FROM idea_eco_design_assets WHERE owner_user_id = $1 ORDER BY created_at DESC',
          [ownerUserId]
        )
      : await pool.query(
          'SELECT id, owner_user_id, product_id, project_id, filename, original_name, mime_type, size_bytes, sha256, status, created_at FROM idea_eco_design_assets ORDER BY created_at DESC'
        );
    return res.rows.map((r) => ({
      id: String(r.id),
      ownerUserId: String(r.owner_user_id),
      productId: (r.product_id || 'idea_design') as EcosystemProductId,
      projectId: r.project_id ? String(r.project_id) : null,
      filename: String(r.filename),
      originalName: String(r.original_name || ''),
      mimeType: String(r.mime_type),
      sizeBytes: Number(r.size_bytes || 0),
      sha256: String(r.sha256 || ''),
      status: (r.status === 'archived' ? 'archived' : 'active') as 'active' | 'archived',
      createdAt: Number(r.created_at),
    }));
  }
  const store = await loadJsonStore();
  const list = ownerUserId
    ? store.designAssets.filter((a) => a.ownerUserId === ownerUserId)
    : store.designAssets;
  return [...list]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(({ dataBase64: _b64, ...meta }) => meta);
}

export async function getUserDesignStorageBytes(ownerUserId: string): Promise<number> {
  const assets = await listDesignAssets(ownerUserId);
  return assets.filter((a) => a.status === 'active').reduce((sum, a) => sum + a.sizeBytes, 0);
}

export async function saveDesignAsset(params: {
  ownerUserId: string;
  projectId?: string | null;
  originalName: string;
  buffer: Buffer;
  mimeType: 'image/webp' | 'image/png' | 'image/jpeg';
}): Promise<DesignAssetRecord> {
  const ext = params.mimeType === 'image/webp' ? 'webp' : params.mimeType === 'image/png' ? 'png' : 'jpg';
  const id = `dasset_${crypto.randomBytes(8).toString('hex')}`;
  const filename = `${id}.${ext}`;
  const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');
  const now = Date.now();
  const record: DesignAssetRecord = {
    id,
    ownerUserId: params.ownerUserId,
    productId: 'idea_design',
    projectId: params.projectId ?? null,
    filename,
    originalName: String(params.originalName || filename).slice(0, 140),
    mimeType: params.mimeType,
    sizeBytes: params.buffer.byteLength,
    sha256,
    status: 'active',
    createdAt: now,
  };

  // Write confined binary file for fast serving
  const assetsDir = resolveAssetsDir();
  await fs.mkdir(assetsDir, { recursive: true });
  const filePath = safeAssetFilePath(filename);
  await fs.writeFile(filePath, params.buffer);

  const dataBase64 = params.buffer.toString('base64');
  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_design_assets (id, owner_user_id, product_id, project_id, filename, original_name, mime_type, size_bytes, sha256, data_base64, status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        record.id,
        record.ownerUserId,
        record.productId,
        record.projectId,
        record.filename,
        record.originalName,
        record.mimeType,
        record.sizeBytes,
        record.sha256,
        dataBase64,
        record.status,
        record.createdAt,
      ]
    );
    return record;
  }

  const store = await loadJsonStore();
  store.designAssets.push({ ...record, dataBase64 });
  await persistJsonStore(store);
  return record;
}

export async function readDesignAssetBinary(
  assetId: string
): Promise<{ meta: DesignAssetRecord; buffer: Buffer } | null> {
  const pool = await getPgPoolIfReady();
  let meta: DesignAssetRecord | null = null;
  let fallbackBase64: string | null = null;

  if (pool) {
    const res = await pool.query('SELECT * FROM idea_eco_design_assets WHERE id = $1 LIMIT 1', [
      assetId,
    ]);
    const r = res.rows[0];
    if (!r) return null;
    meta = {
      id: String(r.id),
      ownerUserId: String(r.owner_user_id),
      productId: (r.product_id || 'idea_design') as EcosystemProductId,
      projectId: r.project_id ? String(r.project_id) : null,
      filename: String(r.filename),
      originalName: String(r.original_name || ''),
      mimeType: String(r.mime_type),
      sizeBytes: Number(r.size_bytes || 0),
      sha256: String(r.sha256 || ''),
      status: (r.status === 'archived' ? 'archived' : 'active') as 'active' | 'archived',
      createdAt: Number(r.created_at),
    };
    fallbackBase64 = r.data_base64 ? String(r.data_base64) : null;
  } else {
    const store = await loadJsonStore();
    const found = store.designAssets.find((a) => a.id === assetId);
    if (!found) return null;
    const { dataBase64, ...rest } = found;
    meta = rest;
    fallbackBase64 = dataBase64 ?? null;
  }

  try {
    const filePath = safeAssetFilePath(meta.filename);
    const buffer = await fs.readFile(filePath);
    return { meta, buffer };
  } catch {
    if (fallbackBase64) {
      return { meta, buffer: Buffer.from(fallbackBase64, 'base64') };
    }
    return null;
  }
}

export async function deleteDesignAsset(
  assetId: string,
  ownerUserId?: string
): Promise<boolean> {
  const all = await listDesignAssets(ownerUserId);
  const found = all.find((a) => a.id === assetId);
  if (!found) return false;

  try {
    const filePath = safeAssetFilePath(found.filename);
    await fs.unlink(filePath).catch(() => {});
  } catch {
    // ignore unlink errors
  }

  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = ownerUserId
      ? await pool.query(
          'DELETE FROM idea_eco_design_assets WHERE id = $1 AND owner_user_id = $2',
          [assetId, ownerUserId]
        )
      : await pool.query('DELETE FROM idea_eco_design_assets WHERE id = $1', [assetId]);
    return (res.rowCount ?? 0) > 0;
  }

  const store = await loadJsonStore();
  const before = store.designAssets.length;
  store.designAssets = store.designAssets.filter((a) =>
    ownerUserId ? !(a.id === assetId && a.ownerUserId === ownerUserId) : a.id !== assetId
  );
  if (store.designAssets.length !== before) {
    await persistJsonStore(store);
    return true;
  }
  return false;
}

// ============================================================
// Audit Logs
// ============================================================

export async function recordEcosystemAuditLog(params: {
  actorUserId: string;
  actorEmail: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  changes?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<EcosystemAuditLogRecord> {
  const entry: EcosystemAuditLogRecord = {
    id: `audit_${crypto.randomBytes(8).toString('hex')}`,
    actorUserId: params.actorUserId,
    actorEmail: params.actorEmail,
    actorName: params.actorName,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    summary: params.summary,
    changesJson: params.changes ?? {},
    ipAddress: params.ipAddress ?? '',
    createdAt: Date.now(),
  };

  const pool = await getPgPoolIfReady();
  if (pool) {
    await pool.query(
      `INSERT INTO idea_eco_audit_logs (id, actor_user_id, actor_email, actor_name, action, target_type, target_id, summary, changes_json, ip_address, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11)`,
      [
        entry.id,
        entry.actorUserId,
        entry.actorEmail,
        entry.actorName,
        entry.action,
        entry.targetType,
        entry.targetId,
        entry.summary,
        JSON.stringify(entry.changesJson),
        entry.ipAddress,
        entry.createdAt,
      ]
    );
    return entry;
  }

  const store = await loadJsonStore();
  store.auditLogs.unshift(entry);
  if (store.auditLogs.length > 2000) {
    store.auditLogs = store.auditLogs.slice(0, 2000);
  }
  await persistJsonStore(store);
  return entry;
}

export async function listEcosystemAuditLogs(limit = 100): Promise<EcosystemAuditLogRecord[]> {
  const safeLimit = Math.max(1, Math.min(500, Math.round(limit)));
  const pool = await getPgPoolIfReady();
  if (pool) {
    const res = await pool.query(
      'SELECT * FROM idea_eco_audit_logs ORDER BY created_at DESC LIMIT $1',
      [safeLimit]
    );
    return res.rows.map((r) => ({
      id: String(r.id),
      actorUserId: String(r.actor_user_id),
      actorEmail: String(r.actor_email),
      actorName: String(r.actor_name),
      action: String(r.action),
      targetType: String(r.target_type),
      targetId: String(r.target_id),
      summary: String(r.summary),
      changesJson: (r.changes_json || {}) as Record<string, unknown>,
      ipAddress: String(r.ip_address || ''),
      createdAt: Number(r.created_at),
    }));
  }
  const store = await loadJsonStore();
  return store.auditLogs.slice(0, safeLimit);
}
