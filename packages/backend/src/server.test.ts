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

  it('enforces per-IP rate limits on learn and tutor routes independently', async () => {
    let clock = 1_000_000;
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
        rateLimitWindowMs: 60_000,
        rateLimitLearnPerWindow: 2,
        rateLimitTutorPerWindow: 1,
      },
      ai: offlineAi,
      search: offlineSearch,
      now: () => clock,
    });

    const first = await app.inject({
      method: 'POST',
      url: '/api/learn',
      headers: { 'x-forwarded-for': '203.0.113.10' },
      payload: { topic: 'Binary trees' },
    });
    expect(first.statusCode).toBe(200);
    expect(first.headers['ratelimit-remaining']).toBe('1');

    const second = await app.inject({
      method: 'POST',
      url: '/api/learn',
      headers: { 'x-forwarded-for': '203.0.113.10' },
      payload: { topic: 'Hash tables' },
    });
    expect(second.statusCode).toBe(200);
    expect(second.headers['ratelimit-remaining']).toBe('0');

    const blocked = await app.inject({
      method: 'POST',
      url: '/api/learn',
      headers: { 'x-forwarded-for': '203.0.113.10' },
      payload: { topic: 'Graphs' },
    });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.headers['retry-after']).toBe('60');
    expect(blocked.json()).toMatchObject({
      error: expect.stringMatching(/rate limit/i),
      retryAfterSeconds: 60,
    });

    // Another client IP is unaffected.
    const otherClient = await app.inject({
      method: 'POST',
      url: '/api/learn',
      headers: { 'x-forwarded-for': '203.0.113.20' },
      payload: { topic: 'Graphs' },
    });
    expect(otherClient.statusCode).toBe(200);

    // Tutor uses its own bucket and health is never rate-limited.
    const tutorFirst = await app.inject({
      method: 'POST',
      url: '/api/tutor',
      headers: { 'x-forwarded-for': '203.0.113.10' },
      payload: {
        workspaceId: 'sample-computer-architecture',
        lessonId: 'ca-l1',
        message: 'Why do computers use bits?',
        lessonTitle: 'Why computers speak in bits',
        lessonText: 'A digital computer stores information as bits.',
        sources: [],
        history: [],
      },
    });
    expect(tutorFirst.statusCode).toBe(200);

    const health = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { 'x-forwarded-for': '203.0.113.10' },
    });
    expect(health.statusCode).toBe(200);

    // After the window expires, the first IP can make requests again.
    clock += 61_000;
    const afterWindow = await app.inject({
      method: 'POST',
      url: '/api/learn',
      headers: { 'x-forwarded-for': '203.0.113.10' },
      payload: { topic: 'Heaps' },
    });
    expect(afterWindow.statusCode).toBe(200);
  });

  it('restricts CORS to configured origins and same-origin requests', async () => {
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
        corsOrigins: ['https://www.trylearninglab.com', 'https://*.cloud.run'],
      },
      ai: offlineAi,
      search: offlineSearch,
    });

    const allowedExact = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://www.trylearninglab.com', host: 'api.example.com' },
    });
    expect(allowedExact.headers['access-control-allow-origin']).toBe('https://www.trylearninglab.com');

    const allowedWildcard = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://learning-lab-demo.cloud.run', host: 'api.example.com' },
    });
    expect(allowedWildcard.headers['access-control-allow-origin']).toBe(
      'https://learning-lab-demo.cloud.run',
    );

    const sameOrigin = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: {
        origin: 'https://service.example.org',
        host: 'service.example.org',
        'x-forwarded-proto': 'https',
      },
    });
    expect(sameOrigin.headers['access-control-allow-origin']).toBe('https://service.example.org');

    const spoofedSuffix = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://evilcloud.run', host: 'api.example.com' },
    });
    expect(spoofedSuffix.headers['access-control-allow-origin']).toBeUndefined();

    const disallowed = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://evil.example', host: 'api.example.com' },
    });
    expect(disallowed.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('reports liveAi when a live AI provider is configured', async () => {
    const fakeLiveAi: AiProvider = {
      name: 'openai',
      available: true,
      async complete() {
        return JSON.stringify({ reply: 'A bit is a 0 or 1.', citationIds: [] });
      },
    };
    app = await buildServer({
      config: {
        host: '127.0.0.1',
        port: 0,
        openaiModel: 'gpt-4o-mini',
        exaApiUrl: 'https://api.exa.ai/search',
        frontendDist: '/tmp/does-not-exist',
      },
      ai: fakeLiveAi,
      search: offlineSearch,
    });
    const health = await app.inject({ method: 'GET', url: '/api/health' });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toMatchObject({ ok: true, liveAi: true, liveSearch: false });
  });
});
