import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import fs from 'node:fs';
import {
  learnRequestSchema,
  sampleWorkspaces,
  tutorRequestSchema,
  workspaceSchema,
} from '@learning-lab/shared';
import {
  DEFAULT_RATE_LIMIT_LEARN_PER_WINDOW,
  DEFAULT_RATE_LIMIT_TUTOR_PER_WINDOW,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  loadConfig,
  hasLiveAi,
  hasLiveSearch,
  type AppConfig,
} from './config.js';
import { LearningEngine } from './learning/engine.js';
import { OpenAiProvider } from './providers/openai.js';
import { UnavailableAiProvider, type AiProvider } from './providers/ai.js';
import { ExaSearchProvider } from './providers/exa.js';
import { UnavailableSearchProvider, type SearchProvider } from './providers/search.js';
import { RateLimiter } from './rate-limit.js';
import { ResearchEngine } from './research/engine.js';

export interface ServerDeps {
  config?: AppConfig;
  ai?: AiProvider;
  search?: SearchProvider;
  now?: () => number;
}

function isOriginAllowed(
  originHeader: string | undefined,
  requestHostHeader: string | undefined,
  requestProtoHeader: string | undefined,
  configuredOrigins: string[],
): boolean {
  if (!originHeader) return false;
  let parsed: URL;
  try {
    parsed = new URL(originHeader);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }

  const normalizedOrigin = parsed.origin.toLowerCase();
  const requestHost = requestHostHeader?.split(',')[0]?.trim().toLowerCase();
  const requestProto = requestProtoHeader?.split(',')[0]?.trim().toLowerCase();
  const protoMatches = !requestProto || parsed.protocol === `${requestProto}:`;
  if (requestHost && protoMatches && parsed.host.toLowerCase() === requestHost) {
    return true;
  }

  if (configuredOrigins.length === 0) {
    return parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
  }

  for (const allowed of configuredOrigins) {
    const entry = allowed.trim().replace(/\/+$/, '').toLowerCase();
    if (!entry) continue;
    if (entry === normalizedOrigin) return true;
    const wildcardMatch = entry.match(/^(https?:)\/\/\*\.(.+)$/);
    if (wildcardMatch) {
      const [, protocol, suffix] = wildcardMatch;
      if (parsed.protocol === protocol && parsed.hostname.toLowerCase().endsWith(`.${suffix}`)) {
        return true;
      }
    }
  }
  return false;
}

export async function buildServer(deps: ServerDeps = {}): Promise<FastifyInstance> {
  const config = deps.config ?? loadConfig();
  const ai =
    deps.ai ??
    (config.openaiApiKey
      ? new OpenAiProvider(config.openaiApiKey, config.openaiModel)
      : new UnavailableAiProvider());
  const search =
    deps.search ??
    (config.exaApiKey
      ? new ExaSearchProvider(config.exaApiKey, config.exaApiUrl)
      : new UnavailableSearchProvider());

  const research = new ResearchEngine(search);
  const learning = new LearningEngine(ai, research);

  const app = Fastify({ logger: false, trustProxy: true });
  const allowedOrigins = config.corsOrigins ?? [];
  await app.register(cors, {
    delegator: (req, callback) => {
      const forwardedHost = req.headers['x-forwarded-host'];
      const host = Array.isArray(forwardedHost)
        ? forwardedHost[0]
        : (forwardedHost ?? req.headers.host);
      const forwardedProto = req.headers['x-forwarded-proto'];
      const proto = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto;
      const allowed = isOriginAllowed(req.headers.origin, host, proto, allowedOrigins);
      callback(null, { origin: allowed });
    },
  });

  const limiter = new RateLimiter(
    config.rateLimitWindowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS,
    deps.now,
  );
  const learnLimit = config.rateLimitLearnPerWindow ?? DEFAULT_RATE_LIMIT_LEARN_PER_WINDOW;
  const tutorLimit = config.rateLimitTutorPerWindow ?? DEFAULT_RATE_LIMIT_TUTOR_PER_WINDOW;

  function enforceRateLimit(
    request: FastifyRequest,
    reply: FastifyReply,
    bucket: 'learn' | 'tutor',
    limit: number,
  ): boolean {
    const result = limiter.consume(bucket, request.ip || 'unknown', limit);
    if (result.limit > 0) {
      reply.header('RateLimit-Limit', String(result.limit));
      reply.header('RateLimit-Remaining', String(result.remaining));
    }
    if (!result.allowed) {
      reply.header('Retry-After', String(result.retryAfterSeconds));
      reply.code(429).send({
        error: `Rate limit reached for this action. Try again in ${result.retryAfterSeconds}s.`,
        retryAfterSeconds: result.retryAfterSeconds,
      });
      return false;
    }
    return true;
  }

  app.get('/api/health', async () => ({
    ok: true,
    service: 'learning-lab',
    liveAi: hasLiveAi(config) || ai.available,
    liveSearch: hasLiveSearch(config) || search.available,
    provenanceHint: ai.available && search.available ? 'live' : 'offline',
  }));

  app.get('/api/status', async () => ({
    liveAi: ai.available,
    liveSearch: search.available,
    aiProvider: ai.name,
    searchProvider: search.name,
  }));

  app.get('/api/samples', async () => sampleWorkspaces);

  app.post('/api/learn', async (request, reply) => {
    if (!enforceRateLimit(request, reply, 'learn', learnLimit)) return;
    const parsed = learnRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid learn request', details: parsed.error.flatten() });
    }
    const workspace = await learning.createWorkspace(parsed.data);
    const validated = workspaceSchema.safeParse(workspace);
    if (!validated.success) {
      return reply.code(500).send({ error: 'Generated workspace failed validation' });
    }
    return validated.data;
  });

  app.post('/api/research', async (request, reply) => {
    if (!enforceRateLimit(request, reply, 'learn', learnLimit)) return;
    const parsed = learnRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid research request', details: parsed.error.flatten() });
    }
    return research.research(parsed.data);
  });

  app.post('/api/tutor', async (request, reply) => {
    if (!enforceRateLimit(request, reply, 'tutor', tutorLimit)) return;
    const parsed = tutorRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid tutor request', details: parsed.error.flatten() });
    }
    return learning.tutor(parsed.data);
  });

  if (fs.existsSync(config.frontendDist)) {
    await app.register(fastifyStatic, {
      root: config.frontendDist,
      prefix: '/',
    });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.code(404).send({ error: 'Not found' });
      }
      return reply.sendFile('index.html');
    });
  }

  return app;
}
