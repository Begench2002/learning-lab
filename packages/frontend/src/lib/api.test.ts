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
});
