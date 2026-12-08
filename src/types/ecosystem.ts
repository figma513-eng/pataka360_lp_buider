import type { AccessRole, FeaturePermissionsMap, SaasPlanTier } from './builder';

export type EcosystemProductId = 'idea_studio' | 'idea_design';

export type EcosystemProductStatus = 'active' | 'maintenance' | 'disabled';

export interface EcosystemProductRecord {
  id: EcosystemProductId;
  name: string;
  tagline: string;
  description: string;
  logoUrl: string;
  frontendUrl: string;
  status: EcosystemProductStatus;
  modules: string[];
  integrationConfig: Record<string, unknown>;
  updatedAt: number;
}

export type DesignPackageTierCode = 'idea_basic' | 'idea_plus_assistant' | 'idea_plus_api' | string;

export interface EcosystemPackageFeatures {
  fullEditor: boolean;
  templates: boolean;
  premiumTemplates: boolean;
  basicRemoveBg: boolean;
  cloudRemoveBg: boolean;
  conversationalAssistant: boolean;
  chatEditorCommands: boolean;
  byoApiEnabled: boolean;
  aiGenerateImage: boolean;
  aiGenerateBackground: boolean;
  aiImageEditing: boolean;
  aiImageEnhancement: boolean;
  aiImageVariations: boolean;
  pinterestExplore: boolean;
  offlinePwa: boolean;
}

export interface EcosystemPackageRecord {
  id: string;
  productId: EcosystemProductId;
  code: DesignPackageTierCode;
  name: string;
  description: string;
  priceIdr: number;
  durationDays: number;
  durationLabel: string;
  features: EcosystemPackageFeatures;
  featureLabels: string[];
  maxProjects: number;
  storageLimitMb: number;
  aiMonthlyQuota: number;
  trialDays: number;
  isActive: boolean;
  sortOrder: number;
  updatedAt: number;
}

export type EcosystemSubscriptionStatus =
  | 'active'
  | 'pending'
  | 'expired'
  | 'suspended'
  | 'cancelled'
  | 'trial';

export interface EcosystemSubscriptionRecord {
  id: string;
  userId: string;
  productId: EcosystemProductId;
  packageId: string;
  packageCode: string;
  packageName: string;
  status: EcosystemSubscriptionStatus;
  startsAt: number;
  expiresAt: number;
  graceEndsAt: number | null;
  customAccess: Partial<EcosystemPackageFeatures> | null;
  customStorageLimitMb: number | null;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export type EcosystemPaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled';

export interface EcosystemPaymentRecord {
  id: string;
  invoiceCode: string;
  userId: string;
  userEmail: string;
  userName: string;
  productId: EcosystemProductId;
  packageId: string;
  packageName: string;
  subscriptionId: string | null;
  amountIdr: number;
  currency: 'IDR';
  paymentMethod: string;
  status: EcosystemPaymentStatus;
  proofUrl: string;
  referenceNote: string;
  reconciled: boolean;
  reconciledAt: number | null;
  reconciledBy: string | null;
  paidAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export type AiProviderType = 'gemini' | 'openai' | 'anthropic' | 'openrouter' | 'custom';

export interface EcosystemAiProviderRecord {
  id: string;
  name: string;
  providerType: AiProviderType;
  baseUrl: string;
  defaultModel: string;
  availableModels: string[];
  enabled: boolean;
  hasApiKey: boolean;
  maskedApiKey: string;
  encryptedApiKey?: string;
  monthlyRequestLimit: number;
  requestsUsed: number;
  lastTestStatus: 'untested' | 'ok' | 'failed';
  lastTestedAt: number | null;
  lastError: string;
  updatedAt: number;
}

export interface UserDesignAiKeyRecord {
  id: string;
  userId: string;
  providerType: AiProviderType;
  label: string;
  baseUrl: string;
  model: string;
  enabled: boolean;
  maskedApiKey: string;
  encryptedApiKey?: string;
  lastTestStatus: 'untested' | 'ok' | 'failed';
  lastTestedAt: number | null;
  lastError: string;
  requestsUsed: number;
  createdAt: number;
  updatedAt: number;
}

export interface DesignCanvasDimensions {
  width: number;
  height: number;
  aspectLabel: string;
}

export interface DesignPinterestReference {
  id: string;
  title: string;
  url: string;
  thumbnailUrl?: string;
  category?: string;
  notes?: string;
  savedAt: number;
}

export interface DesignAssistantMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  intent?: string;
  actionApplied?: boolean;
  createdAt: number;
}

export interface DesignProjectRecord {
  id: string;
  ownerUserId: string;
  title: string;
  platform: 'instagram' | 'facebook' | 'whatsapp' | 'youtube' | 'website' | 'other';
  designType: string;
  dimensions: DesignCanvasDimensions;
  fabricJson: Record<string, unknown>;
  thumbnailDataUrl: string;
  sourceTemplateId: string | null;
  pinterestRefs: DesignPinterestReference[];
  assistantHistory: DesignAssistantMessage[];
  revision: number;
  lastAutosavedAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface DesignProjectRevisionSnapshot {
  revision: number;
  fabricJson: Record<string, unknown>;
  dimensions: DesignCanvasDimensions;
  savedAt: number;
}

export interface DesignTemplateRecord {
  id: string;
  name: string;
  description: string;
  category: string;
  platform: 'instagram' | 'facebook' | 'whatsapp' | 'youtube' | 'website' | 'other';
  tier: 'free' | 'premium';
  isActive: boolean;
  dimensions: DesignCanvasDimensions;
  background: string;
  fabricJson: Record<string, unknown>;
  previewUrl: string;
  editableProperties: string[];
  usageCount: number;
  createdByUserId: string;
  createdAt: number;
  updatedAt: number;
}

export interface DesignAssetRecord {
  id: string;
  ownerUserId: string;
  productId: EcosystemProductId;
  projectId: string | null;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  status: 'active' | 'archived';
  createdAt: number;
}

export interface EcosystemAuditLogRecord {
  id: string;
  actorUserId: string;
  actorEmail: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  changesJson: Record<string, unknown>;
  ipAddress: string;
  createdAt: number;
}

export interface EcosystemPaymentMethodConfig {
  id: string;
  label: string;
  type: 'bank_transfer' | 'qris' | 'ewallet' | 'manual';
  accountName: string;
  accountNumber: string;
  instructions: string;
  enabled: boolean;
}

export interface EcosystemSettingsRecord {
  id: 'default';
  ecosystemName: string;
  allowedOrigins: string[];
  defaultDesignStorageLimitMb: number;
  defaultStudioStorageLimitMb: number;
  enableProductSelector: boolean;
  paymentMethods: EcosystemPaymentMethodConfig[];
  updatedAt: number;
}

export interface EcosystemMeResponse {
  ok: true;
  user: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    createdAt: number;
    lastLoginAt?: number;
  };
  /** Read-only mirror of existing IDEA Studio access — never modified by Control Center */
  ideaStudioAccess: {
    enabled: boolean;
    role: AccessRole;
    permissions: FeaturePermissionsMap;
    unitScope: 'all' | string[];
    planTier: SaasPlanTier;
    maxSites: number;
    subscriptionExpiresAt?: number | null;
  };
  /** Independent IDEA Design product access & package entitlements */
  ideaDesignAccess: {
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
    storageUsedBytes: number;
    projectCount: number;
  };
  controlCenterAccess: {
    enabled: boolean;
    reason: 'super_admin' | 'none';
  };
  products: EcosystemProductRecord[];
  showProductSelector: boolean;
}
