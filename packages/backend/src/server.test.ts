import { afterEach, describe, expect, it } from 'vitest';
import { buildServer } from './server.js';
import type { AiProvider } from './providers/ai.js';
import type { SearchProvider } from './providers/search.js';

const offlineAi: AiProvider = {
  name: 'unavailable',
  available: false,
  async complete() {
    throw new Error('offline');
  },
};

const offlineSearch: SearchProvider = {
  name: 'unavailable',
  available: false,
  async search() {
    return [];
  },
};

describe('backend API routes', () => {
  let app: Awaited<ReturnType<typeof buildServer>> | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  it('reports health without API keys', async () => {
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
      },
      ai: offlineAi,
      search: offlineSearch,
    });
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ok: true,
      service: 'learning-lab',
      liveAi: false,
      liveSearch: false,
    });
  });

  it('returns the two sample workspaces', async () => {
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
      },
      ai: offlineAi,
      search: offlineSearch,
    });
    const response = await app.inject({ method: 'GET', url: '/api/samples' });
    expect(response.statusCode).toBe(200);
    const body = response.json() as Array<{ provenance: string; title: string }>;
    expect(body).toHaveLength(2);
    expect(body.every((item) => item.provenance === 'sample')).toBe(true);
  });

  it('creates a labeled demo workspace when keys are missing', async () => {
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
      },
      ai: offlineAi,
      search: offlineSearch,
    });
    const response = await app.inject({
      method: 'POST',
      url: '/api/learn',
      payload: { topic: 'Help me understand machine learning' },
    });
    expect(response.statusCode).toBe(200);
    const body = response.json() as { provenance: string; chapters: unknown[]; generationNotes: string[] };
    expect(body.provenance).toBe('demo');
    expect(body.chapters.length).toBeGreaterThan(0);
    expect(body.generationNotes.join(' ')).toMatch(/Demo|without live/i);
  });

  it('rejects an empty learn request', async () => {
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
      },
      ai: offlineAi,
      search: offlineSearch,
    });
    const response = await app.inject({
      method: 'POST',
      url: '/api/learn',
      payload: { topic: '' },
    });
    expect(response.statusCode).toBe(400);
  });

  it('answers tutor questions offline from lesson content', async () => {
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
      },
      ai: offlineAi,
      search: offlineSearch,
    });
    const response = await app.inject({
      method: 'POST',
      url: '/api/tutor',
      payload: {
        workspaceId: 'sample-computer-architecture',
        lessonId: 'ca-l1',
        message: 'Why do computers use bits?',
        lessonTitle: 'Why computers speak in bits',
        lessonText:
          'A digital computer stores information as bits: values that are reliably treated as 0 or 1. The bit is the bottom of that stack.',
        sources: [
          {
            id: 'ca-src-mit6004',
            title: 'Computation Structures',
            url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/',
            authorityScore: 95,
            kind: 'research',
          },
        ],
        history: [],
      },
    });
    expect(response.statusCode).toBe(200);
    const body = response.json() as { mode: string; reply: string };
    expect(body.mode).toBe('offline');
    expect(body.reply).toMatch(/bits/i);
  });

  it('refuses off-topic offline tutor questions', async () => {
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
      },
      ai: offlineAi,
      search: offlineSearch,
    });
    const response = await app.inject({
      method: 'POST',
      url: '/api/tutor',
      payload: {
        workspaceId: 'sample-computer-architecture',
        lessonId: 'ca-l1',
        message: 'What is the capital of France?',
        lessonTitle: 'Why computers speak in bits',
        lessonText:
          'A digital computer stores information as bits: values that are reliably treated as 0 or 1. The bit is the bottom of that stack.',
        sources: [],
        history: [],
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().reply).toMatch(/cannot answer that from this lesson/i);
  });
});
