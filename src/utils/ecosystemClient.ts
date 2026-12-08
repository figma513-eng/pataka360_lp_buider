import { authFetch } from './authClient';
import type {
  AiProviderType,
  DesignAssetRecord,
  DesignCanvasDimensions,
  DesignPinterestReference,
  DesignProjectRecord,
  DesignTemplateRecord,
  EcosystemAiProviderRecord,
  EcosystemAuditLogRecord,
  EcosystemMeResponse,
  EcosystemPackageRecord,
  EcosystemPaymentMethodConfig,
  EcosystemPaymentRecord,
  EcosystemProductId,
  EcosystemProductRecord,
  EcosystemSettingsRecord,
  EcosystemSubscriptionRecord,
  EcosystemSubscriptionStatus,
  UserDesignAiKeyRecord,
} from '../types/ecosystem';

export type DesignPlatformTarget = DesignProjectRecord['platform'];

export type DesignAiActionType =
  | 'generate_image'
  | 'generate_background'
  | 'edit_image'
  | 'enhance_image'
  | 'image_variations'
  | 'assistant_copy';

export type EffectiveDesignPackage = EcosystemMeResponse['ideaDesignAccess']['effectivePackage'];

export interface DesignRevisionSummary {
  revision: number;
  dimensions: DesignCanvasDimensions;
  savedAt: number;
}

/**
 * Supports both same-origin execution (when served alongside IDEA Studio)
 * and separate subdomain/domain deployment (via VITE_ECOSYSTEM_API_BASE_URL).
 */
const API_BASE = String(
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_ECOSYSTEM_API_BASE_URL || ''
).replace(/\/+$/, '');

let crossOriginBearerToken: string | null = null;

export function setEcosystemBearerToken(token: string | null): void {
  crossOriginBearerToken = token;
}

export function getEcosystemApiBase(): string {
  return API_BASE || (typeof window !== 'undefined' ? window.location.origin : '');
}

async function ecoRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (crossOriginBearerToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${crossOriginBearerToken}`);
  }

  const url = API_BASE ? `${API_BASE}${path}` : path;
  const response = API_BASE
    ? await fetch(url, {
        ...init,
        headers,
      })
    : await authFetch(url, {
        ...init,
        headers,
      });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error
        : `Permintaan gagal (${response.status})`;
    const err = new Error(errMsg) as Error & { status?: number; code?: string };
    err.status = response.status;
    if (typeof payload?.code === 'string') {
      err.code = payload.code;
    }
    throw err;
  }
  return payload as T;
}

// ============================================================
// Auth Compatibility & Profile
// ============================================================

export async function fetchEcosystemMe(): Promise<EcosystemMeResponse> {
  return ecoRequest<EcosystemMeResponse>('/api/ecosystem/me');
}

export async function exchangeEcosystemLogin(
  email: string,
  password: string
): Promise<{ ok: boolean; accessToken: string; me: EcosystemMeResponse }> {
  const res = await ecoRequest<{ ok: boolean; accessToken: string; me: EcosystemMeResponse }>(
    '/api/ecosystem/auth/exchange',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }
  );
  if (res.accessToken) {
    setEcosystemBearerToken(res.accessToken);
  }
  return res;
}

export async function fetchPublicDesignPackages(): Promise<{
  ok: boolean;
  packages: EcosystemPackageRecord[];
}> {
  return ecoRequest('/api/design/packages');
}

// ============================================================
// IDEA Control Center APIs (/api/ecosystem/admin/*)
// ============================================================

export interface ControlCenterDashboardData {
  summary: {
    totalUsers: number;
    activeUsers: number;
    activeSubscriptions: number;
    totalRevenueIdr: number;
    pendingRevenueIdr: number;
    activeProducts: number;
  };
  productOverview: Array<{
    productId: EcosystemProductId;
    name: string;
    status: EcosystemProductRecord['status'];
    totalProjects: number;
    publishedSites?: number;
    activeSubscriptions?: number;
    roleSystemMode?: string;
  }>;
  transactionSummary: {
    totalCount: number;
    paidCount: number;
    pendingCount: number;
    reconciledCount: number;
    recentPayments: EcosystemPaymentRecord[];
  };
  recentActivities: EcosystemAuditLogRecord[];
}

export async function fetchControlCenterDashboard(): Promise<
  { ok: boolean } & ControlCenterDashboardData
> {
  return ecoRequest('/api/ecosystem/admin/dashboard');
}

export async function fetchControlCenterProducts(): Promise<{
  ok: boolean;
  products: Array<EcosystemProductRecord & { packagesCount?: number }>;
}> {
  return ecoRequest('/api/ecosystem/admin/products');
}

export async function updateControlCenterProduct(
  productId: EcosystemProductId,
  patch: Partial<EcosystemProductRecord>
): Promise<{ ok: boolean; product: EcosystemProductRecord }> {
  return ecoRequest(`/api/ecosystem/admin/products/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export interface ControlCenterUserSummary {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  ideaStudioRoleReadOnly: string;
  ideaStudioPlanTierReadOnly: string;
  productsUsed: EcosystemProductId[];
  activeDesignSubscription: EcosystemSubscriptionRecord | null;
  designProjectCount: number;
  studioProjectCount: number;
  paymentCount: number;
  totalPaidIdr: number;
  createdAt: number;
  lastLoginAt: number | null;
}

export interface ControlCenterUserDetail {
  user: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    ideaStudioRoleReadOnly: string;
    ideaStudioPlanTierReadOnly: string;
    ideaStudioMaxSitesReadOnly: number;
    createdAt: number;
    lastLoginAt: number | null;
  };
  subscriptions: EcosystemSubscriptionRecord[];
  payments: EcosystemPaymentRecord[];
  designProjectsCount: number;
  designStorageBytes: number;
  recentActivities: EcosystemAuditLogRecord[];
}

export async function fetchControlCenterUsers(): Promise<{
  ok: boolean;
  note?: string;
  users: ControlCenterUserSummary[];
}> {
  return ecoRequest('/api/ecosystem/admin/users');
}

export async function fetchControlCenterUserDetail(
  userId: string
): Promise<{ ok: boolean } & ControlCenterUserDetail> {
  return ecoRequest(`/api/ecosystem/admin/users/${encodeURIComponent(userId)}`);
}

export async function fetchControlCenterPackages(productId?: EcosystemProductId): Promise<{
  ok: boolean;
  packages: EcosystemPackageRecord[];
}> {
  const qs = productId ? `?productId=${encodeURIComponent(productId)}` : '';
  return ecoRequest(`/api/ecosystem/admin/packages${qs}`);
}

export async function createControlCenterPackage(
  payload: Partial<EcosystemPackageRecord>
): Promise<{ ok: boolean; package: EcosystemPackageRecord }> {
  return ecoRequest('/api/ecosystem/admin/packages', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateControlCenterPackage(
  packageId: string,
  patch: Partial<EcosystemPackageRecord>
): Promise<{ ok: boolean; package: EcosystemPackageRecord }> {
  return ecoRequest(`/api/ecosystem/admin/packages/${encodeURIComponent(packageId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteControlCenterPackage(packageId: string): Promise<{ ok: boolean }> {
  return ecoRequest(`/api/ecosystem/admin/packages/${encodeURIComponent(packageId)}`, {
    method: 'DELETE',
  });
}

export async function fetchControlCenterSubscriptions(filters?: {
  status?: EcosystemSubscriptionStatus | '';
  productId?: EcosystemProductId | '';
}): Promise<{ ok: boolean; subscriptions: EcosystemSubscriptionRecord[] }> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.productId) params.set('productId', filters.productId);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return ecoRequest(`/api/ecosystem/admin/subscriptions${qs}`);
}

export async function createControlCenterSubscription(payload: {
  userId: string;
  packageId: string;
  status?: EcosystemSubscriptionStatus;
  graceDays?: number;
  notes?: string;
}): Promise<{ ok: boolean; subscription: EcosystemSubscriptionRecord }> {
  return ecoRequest('/api/ecosystem/admin/subscriptions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateControlCenterSubscription(
  subscriptionId: string,
  patch: {
    action?: 'activate' | 'renew' | 'suspend' | 'cancel';
    packageId?: string;
    status?: EcosystemSubscriptionStatus;
    graceDays?: number;
    customStorageLimitMb?: number | null;
    notes?: string;
  }
): Promise<{ ok: boolean; subscription: EcosystemSubscriptionRecord }> {
  return ecoRequest(`/api/ecosystem/admin/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function fetchControlCenterPayments(): Promise<{
  ok: boolean;
  payments: EcosystemPaymentRecord[];
}> {
  return ecoRequest('/api/ecosystem/admin/payments');
}

export async function createControlCenterPayment(payload: {
  userId: string;
  packageId: string;
  subscriptionId?: string;
  amountIdr?: number;
  paymentMethod: string;
  referenceNote?: string;
}): Promise<{ ok: boolean; payment: EcosystemPaymentRecord }> {
  return ecoRequest('/api/ecosystem/admin/payments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function confirmControlCenterPayment(
  paymentId: string
): Promise<{ ok: boolean; payment: EcosystemPaymentRecord }> {
  return ecoRequest(`/api/ecosystem/admin/payments/${encodeURIComponent(paymentId)}/confirm`, {
    method: 'POST',
    body: JSON.stringify({ activateSubscription: true }),
  });
}

export async function reconcileControlCenterPayment(
  paymentId: string
): Promise<{ ok: boolean; payment: EcosystemPaymentRecord }> {
  return ecoRequest(`/api/ecosystem/admin/payments/${encodeURIComponent(paymentId)}/reconcile`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function fetchControlCenterAiProviders(): Promise<{
  ok: boolean;
  providers: EcosystemAiProviderRecord[];
  userByoKeysCount?: number;
  totalByoRequestsUsed?: number;
}> {
  return ecoRequest('/api/ecosystem/admin/ai-providers');
}

export async function createControlCenterAiProvider(payload: {
  providerType: AiProviderType;
  name: string;
  baseUrl?: string;
  defaultModel: string;
  availableModels?: string[];
  monthlyRequestLimit?: number;
  apiKey?: string;
}): Promise<{ ok: boolean; provider: EcosystemAiProviderRecord }> {
  return ecoRequest('/api/ecosystem/admin/ai-providers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateControlCenterAiProvider(
  providerId: string,
  patch: Partial<EcosystemAiProviderRecord> & { apiKey?: string; removeKey?: boolean }
): Promise<{ ok: boolean; provider: EcosystemAiProviderRecord }> {
  return ecoRequest(`/api/ecosystem/admin/ai-providers/${encodeURIComponent(providerId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function testControlCenterAiProvider(
  providerId: string
): Promise<{ ok: boolean; provider: EcosystemAiProviderRecord; message?: string }> {
  return ecoRequest(`/api/ecosystem/admin/ai-providers/${encodeURIComponent(providerId)}/test`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function deleteControlCenterAiProvider(providerId: string): Promise<{ ok: boolean }> {
  return ecoRequest(`/api/ecosystem/admin/ai-providers/${encodeURIComponent(providerId)}`, {
    method: 'DELETE',
  });
}

export interface ControlCenterStorageData {
  limits: {
    defaultDesignStorageLimitMb: number;
    defaultStudioStorageLimitMb: number;
  };
  usageByProduct: {
    idea_design: { totalBytes: number; fileCount: number };
  };
  usageByUser: Array<{
    userId: string;
    email: string;
    name: string;
    bytes: number;
    files: number;
  }>;
  assets: DesignAssetRecord[];
}

export async function fetchControlCenterStorage(): Promise<
  { ok: boolean } & ControlCenterStorageData
> {
  return ecoRequest('/api/ecosystem/admin/storage');
}

export async function updateControlCenterStorageLimits(patch: {
  defaultDesignStorageLimitMb?: number;
  defaultStudioStorageLimitMb?: number;
}): Promise<{ ok: boolean; settings: EcosystemSettingsRecord }> {
  return ecoRequest('/api/ecosystem/admin/storage/limits', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteControlCenterAsset(assetId: string): Promise<{ ok: boolean }> {
  return ecoRequest(`/api/ecosystem/admin/storage/assets/${encodeURIComponent(assetId)}`, {
    method: 'DELETE',
  });
}

export interface ControlCenterAnalyticsPayload {
  totalUsers: number;
  ideaStudioProjects: number;
  ideaDesignProjects: number;
  ideaDesignTemplates: number;
  subscriptionsByStatus: Record<string, number>;
  subscriptionsByPackage: Record<string, number>;
  revenuePaidIdr: number;
  adminActionsCount: number;
}

export async function fetchControlCenterAnalytics(): Promise<{
  ok: boolean;
  analytics: ControlCenterAnalyticsPayload;
}> {
  return ecoRequest('/api/ecosystem/admin/analytics');
}

export async function fetchControlCenterAuditLogs(limit = 100): Promise<{
  ok: boolean;
  logs: EcosystemAuditLogRecord[];
}> {
  return ecoRequest(`/api/ecosystem/admin/audit-logs?limit=${limit}`);
}

export async function fetchControlCenterSettings(): Promise<{
  ok: boolean;
  settings: EcosystemSettingsRecord;
}> {
  return ecoRequest('/api/ecosystem/admin/settings');
}

export async function updateControlCenterSettings(patch: {
  ecosystemName?: string;
  allowedOrigins?: string[];
  defaultDesignStorageLimitMb?: number;
  defaultStudioStorageLimitMb?: number;
  enableProductSelector?: boolean;
  paymentMethods?: EcosystemPaymentMethodConfig[];
}): Promise<{ ok: boolean; settings: EcosystemSettingsRecord }> {
  return ecoRequest('/api/ecosystem/admin/settings', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function fetchAdminDesignTemplates(): Promise<{
  ok: boolean;
  templates: DesignTemplateRecord[];
}> {
  return ecoRequest('/api/ecosystem/admin/design-templates');
}

export async function createAdminDesignTemplate(
  payload: Partial<DesignTemplateRecord>
): Promise<{ ok: boolean; template: DesignTemplateRecord }> {
  return ecoRequest('/api/ecosystem/admin/design-templates', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminDesignTemplate(
  templateId: string,
  patch: Partial<DesignTemplateRecord>
): Promise<{ ok: boolean; template: DesignTemplateRecord }> {
  return ecoRequest(`/api/ecosystem/admin/design-templates/${encodeURIComponent(templateId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteAdminDesignTemplate(templateId: string): Promise<{ ok: boolean }> {
  return ecoRequest(`/api/ecosystem/admin/design-templates/${encodeURIComponent(templateId)}`, {
    method: 'DELETE',
  });
}

// ============================================================
// IDEA Design APIs (/api/design/*)
// ============================================================

export async function fetchDesignProjects(): Promise<{
  ok: boolean;
  projects: DesignProjectRecord[];
  readOnly?: boolean;
}> {
  return ecoRequest('/api/design/projects');
}

export async function createDesignProject(payload: {
  title: string;
  platform: DesignPlatformTarget;
  designType?: string;
  dimensions: DesignCanvasDimensions;
  sourceTemplateId?: string;
  fabricJson?: Record<string, unknown>;
  thumbnailDataUrl?: string;
}): Promise<{ ok: boolean; project: DesignProjectRecord }> {
  return ecoRequest('/api/design/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchDesignProjectDetail(projectId: string): Promise<{
  ok: boolean;
  project: DesignProjectRecord;
  revisions: DesignRevisionSummary[];
}> {
  return ecoRequest(`/api/design/projects/${encodeURIComponent(projectId)}`);
}

export async function updateDesignProject(
  projectId: string,
  patch: Partial<DesignProjectRecord>
): Promise<{ ok: boolean; project: DesignProjectRecord }> {
  return ecoRequest(`/api/design/projects/${encodeURIComponent(projectId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function autosaveDesignProject(
  projectId: string,
  payload: {
    fabricJson: Record<string, unknown>;
    thumbnailDataUrl?: string;
    assistantHistory?: Array<{ id: string; role: 'assistant' | 'user'; text: string; createdAt: number }>;
  }
): Promise<{ ok: boolean; revision: number; lastAutosavedAt: number }> {
  return ecoRequest(`/api/design/projects/${encodeURIComponent(projectId)}/autosave`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function restoreDesignProject(
  projectId: string,
  revision?: number
): Promise<{ ok: boolean; restoredFromRevision: number; project: DesignProjectRecord }> {
  return ecoRequest(`/api/design/projects/${encodeURIComponent(projectId)}/restore`, {
    method: 'POST',
    body: JSON.stringify(revision ? { revision } : {}),
  });
}

export async function deleteDesignProject(projectId: string): Promise<{ ok: boolean }> {
  return ecoRequest(`/api/design/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
  });
}

export async function fetchDesignTemplates(filters?: {
  category?: string;
  platform?: string;
}): Promise<{
  ok: boolean;
  templates: Array<DesignTemplateRecord & { locked?: boolean }>;
}> {
  const params = new URLSearchParams();
  if (filters?.category) params.set('category', filters.category);
  if (filters?.platform) params.set('platform', filters.platform);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return ecoRequest(`/api/design/templates${qs}`);
}

export async function fetchPinterestSearchLink(
  q: string,
  category?: string
): Promise<{
  ok: boolean;
  query: string;
  officialSearchUrl: string;
  embedNotice: string;
}> {
  const params = new URLSearchParams({ q });
  if (category) params.set('category', category);
  return ecoRequest(`/api/design/pinterest/search-link?${params.toString()}`);
}

export async function fetchProjectPinterestRefs(projectId: string): Promise<{
  ok: boolean;
  references: DesignPinterestReference[];
}> {
  return ecoRequest(`/api/design/projects/${encodeURIComponent(projectId)}/pinterest-refs`);
}

export async function saveProjectPinterestRef(
  projectId: string,
  payload: {
    title: string;
    url: string;
    category?: string;
    notes?: string;
  }
): Promise<{
  ok: boolean;
  reference: DesignPinterestReference;
  references: DesignPinterestReference[];
}> {
  return ecoRequest(`/api/design/projects/${encodeURIComponent(projectId)}/pinterest-refs`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteProjectPinterestRef(
  projectId: string,
  refId: string
): Promise<{ ok: boolean; references: DesignPinterestReference[] }> {
  return ecoRequest(
    `/api/design/projects/${encodeURIComponent(projectId)}/pinterest-refs/${encodeURIComponent(refId)}`,
    { method: 'DELETE' }
  );
}

export async function fetchDesignAiKeys(): Promise<{
  ok: boolean;
  byoApiEnabled: boolean;
  keys: UserDesignAiKeyRecord[];
}> {
  return ecoRequest('/api/design/ai-keys');
}

export async function createDesignAiKey(payload: {
  providerType: AiProviderType;
  label: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
}): Promise<{ ok: boolean; key: UserDesignAiKeyRecord }> {
  return ecoRequest('/api/design/ai-keys', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function testDesignAiKey(
  keyId: string
): Promise<{ ok: boolean; key: UserDesignAiKeyRecord; message?: string }> {
  return ecoRequest(`/api/design/ai-keys/${encodeURIComponent(keyId)}/test`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function updateDesignAiKey(
  keyId: string,
  patch: { enabled?: boolean; model?: string; label?: string }
): Promise<{ ok: boolean; key: UserDesignAiKeyRecord }> {
  return ecoRequest(`/api/design/ai-keys/${encodeURIComponent(keyId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteDesignAiKey(keyId: string): Promise<{ ok: boolean }> {
  return ecoRequest(`/api/design/ai-keys/${encodeURIComponent(keyId)}`, {
    method: 'DELETE',
  });
}

export async function executeDesignAiAction(payload: {
  keyId?: string;
  action: DesignAiActionType;
  prompt: string;
  context?: Record<string, unknown>;
}): Promise<{
  ok: boolean;
  action?: DesignAiActionType;
  providerType?: AiProviderType;
  model?: string;
  text?: string;
  textOutput?: string;
  output?: string;
  imageDataUrl?: string;
  message?: string;
}> {
  return ecoRequest('/api/design/ai/execute', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchDesignAssets(): Promise<{
  ok: boolean;
  assets: Array<DesignAssetRecord & { url: string }>;
  storageUsedBytes: number;
  storageLimitBytes: number;
}> {
  return ecoRequest('/api/design/assets');
}

export async function uploadDesignAsset(payload: {
  dataUrl: string;
  filename: string;
  projectId?: string;
}): Promise<{ ok: boolean; asset: DesignAssetRecord & { url: string } }> {
  return ecoRequest('/api/design/assets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteDesignAsset(assetId: string): Promise<{ ok: boolean }> {
  return ecoRequest(`/api/design/assets/${encodeURIComponent(assetId)}`, {
    method: 'DELETE',
  });
}

export interface CuratedPinterestItem {
  id: string;
  title: string;
  url: string;
  category: string;
  notes?: string;
}

export async function fetchCuratedPinterestEmbeds(): Promise<{
  ok: boolean;
  items: CuratedPinterestItem[];
}> {
  return ecoRequest('/api/design/pinterest/curated');
}

export async function saveCuratedPinterestEmbeds(
  items: Array<Omit<CuratedPinterestItem, 'id'> & { id?: string }>
): Promise<{ ok: boolean; items: CuratedPinterestItem[] }> {
  return ecoRequest('/api/ecosystem/admin/pinterest/curated', {
    method: 'PUT',
    body: JSON.stringify({ items }),
  });
}

export async function resolvePinterestShortUrl(url: string): Promise<{
  ok: boolean;
  originalUrl: string;
  resolvedUrl: string;
  kind: 'pin' | 'board' | 'user' | 'link';
  pinId: string | null;
  embedIframeUrl: string | null;
}> {
  return ecoRequest('/api/design/pinterest/resolve', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
}

export async function checkRemoveBackgroundMode(mode: 'local' | 'cloud'): Promise<{
  ok: boolean;
  mode: 'local' | 'cloud';
  outputFormat: string;
  alphaTransparencyRequired: boolean;
  supportsLocalFallback: boolean;
  message: string;
}> {
  return ecoRequest('/api/design/remove-background', {
    method: 'POST',
    body: JSON.stringify({ mode }),
  });
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
