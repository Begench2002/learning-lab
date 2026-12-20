import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import fs from 'node:fs';
import {
  learnRequestSchema,
  sampleWorkspaces,
  tutorRequestSchema,
  workspaceSchema,
} from '@learning-lab/shared';
import { loadConfig, hasLiveAi, hasLiveSearch, type AppConfig } from './config.js';
import { LearningEngine } from './learning/engine.js';
import { OpenAiProvider } from './providers/openai.js';
import { UnavailableAiProvider, type AiProvider } from './providers/ai.js';
import { ExaSearchProvider } from './providers/exa.js';
import { UnavailableSearchProvider, type SearchProvider } from './providers/search.js';
import { ResearchEngine } from './research/engine.js';

export interface ServerDeps {
  config?: AppConfig;
  ai?: AiProvider;
  search?: SearchProvider;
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

  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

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
    const parsed = learnRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid research request', details: parsed.error.flatten() });
    }
    return research.research(parsed.data);
  });

  app.post('/api/tutor', async (request, reply) => {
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
