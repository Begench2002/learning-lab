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
  };
}

export function hasLiveAi(config: AppConfig): boolean {
  return Boolean(config.openaiApiKey);
}

export function hasLiveSearch(config: AppConfig): boolean {
  return Boolean(config.exaApiKey);
}
