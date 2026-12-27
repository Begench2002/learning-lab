import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../../.env') });
dotenv.config();

export interface AppConfig {
  host: string;
  port: number;
  openaiApiKey?: string;
  openaiModel: string;
  exaApiKey?: string;
  exaApiUrl: string;
  frontendDist: string;
  corsOrigins?: string[];
  rateLimitWindowMs?: number;
  rateLimitLearnPerWindow?: number;
  rateLimitTutorPerWindow?: number;
}

export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
export const DEFAULT_RATE_LIMIT_LEARN_PER_WINDOW = 10;
export const DEFAULT_RATE_LIMIT_TUTOR_PER_WINDOW = 40;

function parseOriginList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function parseNonNegativeInt(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallback;
}

export function loadConfig(): AppConfig {
  return {
    host: process.env.HOST || '0.0.0.0',
    port: Number(process.env.PORT || 3001),
    openaiApiKey: process.env.OPENAI_API_KEY || undefined,
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    exaApiKey: process.env.EXA_API_KEY || undefined,
    exaApiUrl: process.env.EXA_API_URL || 'https://api.exa.ai/search',
    frontendDist: path.resolve(here, '../../frontend/dist'),
    corsOrigins: parseOriginList(process.env.CORS_ORIGINS),
    rateLimitWindowMs: parseNonNegativeInt(process.env.RATE_LIMIT_WINDOW_MS, DEFAULT_RATE_LIMIT_WINDOW_MS),
    rateLimitLearnPerWindow: parseNonNegativeInt(
      process.env.RATE_LIMIT_LEARN_PER_HOUR,
      DEFAULT_RATE_LIMIT_LEARN_PER_WINDOW,
    ),
    rateLimitTutorPerWindow: parseNonNegativeInt(
      process.env.RATE_LIMIT_TUTOR_PER_HOUR,
      DEFAULT_RATE_LIMIT_TUTOR_PER_WINDOW,
    ),
  };
}

export function hasLiveAi(config: AppConfig): boolean {
  return Boolean(config.openaiApiKey);
}

export function hasLiveSearch(config: AppConfig): boolean {
  return Boolean(config.exaApiKey);
}
