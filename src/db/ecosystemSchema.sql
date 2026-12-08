-- IDEA Ecosystem & IDEA Design — Isolated PostgreSQL Tables
-- Strictly separated from IDEA Studio (Lynk Builder) users, sessions, roles, and projects tables.
-- Never modifies existing IDEA Studio auth, roles, permissions, or SaaS tables.

CREATE TABLE IF NOT EXISTS idea_eco_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  frontend_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  integration_config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS idea_eco_packages (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_idr INTEGER NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL DEFAULT 90,
  duration_label TEXT NOT NULL DEFAULT '3 bulan',
  features_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  feature_labels_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_projects INTEGER NOT NULL DEFAULT 25,
  storage_limit_mb INTEGER NOT NULL DEFAULT 500,
  ai_monthly_quota INTEGER NOT NULL DEFAULT 0,
  trial_days INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 1,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_packages_product ON idea_eco_packages (product_id, sort_order);

CREATE TABLE IF NOT EXISTS idea_eco_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  package_id TEXT NOT NULL,
  package_code TEXT NOT NULL,
  package_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  starts_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  grace_ends_at BIGINT,
  custom_access_json JSONB,
  custom_storage_limit_mb INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_subscriptions_user ON idea_eco_subscriptions (user_id, product_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS idea_eco_payments (
  id TEXT PRIMARY KEY,
  invoice_code TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  user_email TEXT NOT NULL DEFAULT '',
  user_name TEXT NOT NULL DEFAULT '',
  product_id TEXT NOT NULL,
  package_id TEXT NOT NULL,
  package_name TEXT NOT NULL,
  subscription_id TEXT,
  amount_idr INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'IDR',
  payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
  status TEXT NOT NULL DEFAULT 'pending',
  proof_url TEXT NOT NULL DEFAULT '',
  reference_note TEXT NOT NULL DEFAULT '',
  reconciled BOOLEAN NOT NULL DEFAULT FALSE,
  reconciled_at BIGINT,
  reconciled_by TEXT,
  paid_at BIGINT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_payments_user ON idea_eco_payments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_idea_eco_payments_status ON idea_eco_payments (status, created_at DESC);

CREATE TABLE IF NOT EXISTS idea_eco_ai_providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider_type TEXT NOT NULL,
  base_url TEXT NOT NULL,
  default_model TEXT NOT NULL,
  available_models_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  encrypted_api_key TEXT NOT NULL DEFAULT '',
  masked_api_key TEXT NOT NULL DEFAULT '',
  monthly_request_limit INTEGER NOT NULL DEFAULT 1000,
  requests_used INTEGER NOT NULL DEFAULT 0,
  last_test_status TEXT NOT NULL DEFAULT 'untested',
  last_tested_at BIGINT,
  last_error TEXT NOT NULL DEFAULT '',
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS idea_eco_user_ai_keys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  provider_type TEXT NOT NULL,
  label TEXT NOT NULL,
  base_url TEXT NOT NULL,
  model TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  encrypted_api_key TEXT NOT NULL,
  masked_api_key TEXT NOT NULL,
  last_test_status TEXT NOT NULL DEFAULT 'untested',
  last_tested_at BIGINT,
  last_error TEXT NOT NULL DEFAULT '',
  requests_used INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_user_ai_keys_user ON idea_eco_user_ai_keys (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS idea_eco_design_projects (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'instagram',
  design_type TEXT NOT NULL DEFAULT 'Promosi produk',
  dimensions_json JSONB NOT NULL,
  fabric_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  thumbnail_data_url TEXT NOT NULL DEFAULT '',
  source_template_id TEXT,
  pinterest_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  assistant_history_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  revisions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  revision INTEGER NOT NULL DEFAULT 1,
  last_autosaved_at BIGINT NOT NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_design_projects_owner ON idea_eco_design_projects (owner_user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS idea_eco_design_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Promosi produk',
  platform TEXT NOT NULL DEFAULT 'instagram',
  tier TEXT NOT NULL DEFAULT 'free',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  dimensions_json JSONB NOT NULL,
  background TEXT NOT NULL DEFAULT '#FFFFFF',
  fabric_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  preview_url TEXT NOT NULL DEFAULT '',
  editable_properties_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_by_user_id TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_design_templates_active ON idea_eco_design_templates (is_active, tier, updated_at DESC);

CREATE TABLE IF NOT EXISTS idea_eco_design_assets (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL,
  product_id TEXT NOT NULL DEFAULT 'idea_design',
  project_id TEXT,
  filename TEXT NOT NULL UNIQUE,
  original_name TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  data_base64 TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_design_assets_owner ON idea_eco_design_assets (owner_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS idea_eco_audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  changes_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_idea_eco_audit_logs_created ON idea_eco_audit_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS idea_eco_settings (
  id TEXT PRIMARY KEY,
  ecosystem_name TEXT NOT NULL DEFAULT 'IDEA Ecosystem',
  allowed_origins_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  default_design_storage_limit_mb INTEGER NOT NULL DEFAULT 500,
  default_studio_storage_limit_mb INTEGER NOT NULL DEFAULT 1024,
  enable_product_selector BOOLEAN NOT NULL DEFAULT TRUE,
  payment_methods_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at BIGINT NOT NULL
);
