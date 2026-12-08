import type { Express } from 'express';
import {
  createEcosystemCorsMiddleware,
  matchesAllowedOrigin,
  parseAllowedOriginsEnv,
} from './corsGuard.ts';
import {
  registerControlCenterRoutes,
  type ControlCenterRouteDeps,
} from './controlCenterRoutes.ts';
import { registerEcosystemAndDesignRoutes } from './designRoutes.ts';
import { getEcosystemSettings } from './ecosystemRepository.ts';

export async function getAllAllowedEcosystemOrigins(): Promise<string[]> {
  const envPatterns = parseAllowedOriginsEnv();
  try {
    const settings = await getEcosystemSettings();
    return Array.from(new Set([...envPatterns, ...(settings.allowedOrigins || [])]));
  } catch {
    return envPatterns;
  }
}

export async function isAllowlistedEcosystemOrigin(origin: string | undefined): Promise<boolean> {
  if (!origin) return false;
  const patterns = await getAllAllowedEcosystemOrigins();
  return matchesAllowedOrigin(origin, patterns);
}

export function createEcosystemCorsHandler() {
  return createEcosystemCorsMiddleware(async () => {
    const settings = await getEcosystemSettings();
    return settings.allowedOrigins || [];
  });
}

export function mountIdeaEcosystemBackend(app: Express, deps: ControlCenterRouteDeps): void {
  registerEcosystemAndDesignRoutes(app, deps);
  registerControlCenterRoutes(app, deps);
}
