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

  it('grounds offline tutor replies in the lesson text', () => {
    const response = offlineTutorReply({
      workspaceId: 'ws',
      lessonId: 'lesson',
      message: 'What is a bit?',
      lessonTitle: 'Bits',
      lessonText: 'A digital computer stores information as bits: values that are reliably treated as 0 or 1.',
      sources: [],
      history: [],
    });
    expect(response.mode).toBe('offline');
    expect(response.reply).toMatch(/bits/i);
  });
});
