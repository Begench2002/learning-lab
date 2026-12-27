import { describe, expect, it } from 'vitest';
import { createDemoWorkspace } from './demo-workspace.js';
import { offlineTutorReply } from './offline-tutor.js';
import { workspaceSchema } from './workspace-schema.js';

describe('offline learning fallbacks', () => {
  it('creates a validated demo workspace without inventing citations', () => {
    const workspace = createDemoWorkspace({ topic: 'Teach me how the human heart works' });
    expect(workspaceSchema.safeParse(workspace).success).toBe(true);
    expect(workspace.provenance).toBe('demo');
    expect(workspace.sources).toEqual([]);
    expect(workspace.evidenceFlags[0]?.kind).toBe('insufficient');
  });

  it('keeps an unrelated topic centered on the learner and their own sources', () => {
    const personalization = {
      university: 'City College',
      courseName: 'BIO 12',
      learningObjectives: 'Describe the route from heart to lung',
    };
    const w = createDemoWorkspace({
      topic: 'Cardiac circulation',
      personalization,
      documents: [{ name: 'my-notes.txt', mimeType: 'text/plain', textExcerpt: 'Private excerpt' }],
    });
    expect(workspaceSchema.safeParse(w).success).toBe(true);
    expect(w.personalization).toEqual(personalization);
    expect(w.uploads[0].name).toBe('my-notes.txt');
    expect(JSON.stringify(w.chapters)).not.toMatch(
      /Private excerpt|API_KEY|binary converter|sorting visualizer/,
    );
    expect(
      w.chapters
        .flatMap((c) => c.lessons)
        .map((l) => l.title)
        .join(' '),
    ).toMatch(/Cardiac circulation/);
    expect(
      w.chapters
        .flatMap((c) => c.lessons)
        .flatMap((l) => l.interactiveIds)
        .every((id) => !!w.interactives[id]),
    ).toBe(true);
  });

  it('grounds offline tutor replies in the lesson text', () => {
    const response = offlineTutorReply({
      workspaceId: 'ws',
      lessonId: 'lesson',
      message: 'What is a bit?',
      lessonTitle: 'Bits',
      lessonText:
        'A digital computer stores information as bits: values that are reliably treated as 0 or 1.',
      sources: [],
      history: [],
    });
    expect(response.mode).toBe('offline');
    expect(response.reply).toMatch(/bits/i);
  });
});
