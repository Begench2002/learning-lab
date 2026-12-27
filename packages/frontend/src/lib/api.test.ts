import { beforeEach, describe, expect, it, vi } from 'vitest';
import { askTutor, createLearningWorkspace, fetchHealth, resetBackendStateForTests } from './api';

describe('static hosting API fallbacks', () => {
  beforeEach(() => {
    resetBackendStateForTests();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('missing', { status: 404 })),
    );
  });

  it('reports offline health when the backend is missing', async () => {
    await expect(fetchHealth()).resolves.toMatchObject({
      liveAi: false,
      liveSearch: false,
      provenanceHint: 'offline',
    });
  });

  it('creates a local demo workspace when /api/learn is unavailable', async () => {
    const workspace = await createLearningWorkspace({ topic: 'Help me understand machine learning' });
    expect(workspace.provenance).toBe('demo');
    expect(workspace.chapters.length).toBeGreaterThan(0);
    expect(workspace.generationNotes?.join(' ')).toMatch(/demo|unreachable/i);
  });

  it('answers tutor questions offline when /api/tutor is unavailable', async () => {
    const response = await askTutor({
      workspaceId: 'sample-computer-architecture',
      lessonId: 'ca-l1',
      message: 'Why do computers use bits?',
      lessonTitle: 'Why computers speak in bits',
      lessonText:
        'A digital computer stores information as bits: values that are reliably treated as 0 or 1. The bit is the bottom of that stack.',
      sources: [],
      history: [],
    });
    expect(response.mode).toBe('offline');
    expect(response.reply).toMatch(/bits/i);
  });

  it('surfaces clean JSON error messages for 429 rate-limit responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.endsWith('/api/health')) {
          return new Response(
            JSON.stringify({ ok: true, service: 'learning-lab', liveAi: true, liveSearch: false, provenanceHint: 'offline' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({ error: 'Rate limit reached for this action. Try again in 60s.' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    await expect(createLearningWorkspace({ topic: 'Machine learning' })).rejects.toThrow(
      'Rate limit reached for this action. Try again in 60s.',
    );

    await expect(
      askTutor({
        workspaceId: 'sample-computer-architecture',
        lessonId: 'ca-l1',
        message: 'Why bits?',
        lessonTitle: 'Why computers speak in bits',
        lessonText: 'Bits are 0 or 1.',
        sources: [],
        history: [],
      }),
    ).rejects.toThrow('Rate limit reached for this action. Try again in 60s.');
  });
});
