import crypto from 'node:crypto';
import { cleanEnvSecret, getSessionSigningSecret } from '../secrets.ts';

const ENVELOPE_PREFIX = 'enc:v1:';

function deriveVaultKey(): Buffer {
  const explicitKey = cleanEnvSecret(process.env.ECOSYSTEM_ENCRYPTION_KEY);
  const material = explicitKey && explicitKey.length >= 16 ? explicitKey : getSessionSigningSecret();
  return crypto
    .createHmac('sha256', 'idea-ecosystem-api-key-vault-v1')
    .update(material)
    .digest();
}

/**
 * Encrypts sensitive API keys at rest using AES-256-GCM with a random 96-bit IV.
 */
export function encryptVaultSecret(plaintext: string): string {
  const clean = String(plaintext || '').trim();
  if (!clean) {
    throw new Error('Secret value cannot be empty.');
  }
  const key = deriveVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${ENVELOPE_PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts an AES-256-GCM encrypted secret strictly inside backend memory.
 * Never expose decrypted values to client responses or logs.
 */
export function decryptVaultSecret(envelope: string): string {
  const raw = String(envelope || '').trim();
  if (!raw.startsWith(ENVELOPE_PREFIX)) {
    throw new Error('Invalid encrypted secret format.');
  }
  const parts = raw.slice(ENVELOPE_PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted secret payload.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = deriveVaultKey();
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(dataB64, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

/**
 * Returns a non-reversible masked preview of an API key (e.g. "sk-pr...9f2a").
 */
export function maskVaultSecret(plaintext: string): string {
  const clean = String(plaintext || '').trim();
  if (!clean) return '';
  if (clean.length <= 8) {
    return `${clean.slice(0, 2)}••••`;
  }
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`;
}
