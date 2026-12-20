import {
  createId,
  nowIso,
  workspaceSchema,
  type LearnRequest,
  type ResearchSource,
  type TutorRequest,
  type TutorResponse,
  type Workspace,
} from '@learning-lab/shared';
import type { AiProvider } from '../providers/ai.js';
import { ResearchEngine, type ResearchResult } from '../research/engine.js';
import { createDemoWorkspace } from './demo.js';
import { offlineTutorReply } from './offline-tutor.js';

function sourceBrief(sources: ResearchSource[]): string {
  return sources
    .map((source, index) => {
      const passages = (source.passages ?? []).slice(0, 2).join(' ');
      return `[${index + 1}] id=${source.id} title=${source.title} url=${source.url} snippet=${source.snippet ?? ''} passages=${passages}`;
    })
    .join('\n');
}

export class LearningEngine {
  constructor(
    private readonly ai: AiProvider,
    private readonly research: ResearchEngine,
  ) {}

  async createWorkspace(request: LearnRequest): Promise<Workspace> {
    const research = await this.research.research(request);
    if (!this.ai.available) {
      return createDemoWorkspace(request, research.sources, research.notes);
    }

    try {
      const generated = await this.generateLiveWorkspace(request, research);
      const parsed = workspaceSchema.safeParse(generated);
      if (!parsed.success) {
        const demo = createDemoWorkspace(request, research.sources, [
          ...research.notes,
          'Live generation returned invalid curriculum JSON, so a demo workspace was created instead.',
        ]);
        return demo;
      }
      return parsed.data as Workspace;
    } catch (error) {
      return createDemoWorkspace(request, research.sources, [
        ...research.notes,
        `Live generation failed: ${error instanceof Error ? error.message : 'unknown error'}`,
      ]);
    }
  }

  async tutor(request: TutorRequest): Promise<TutorResponse> {
    if (!this.ai.available) {
      return offlineTutorReply(request);
    }

    const allowedIds = new Set(request.sources.map((source) => source.id));
    const completion = await this.ai.complete({
      json: true,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You are a context-aware tutor. Use only the provided lesson text and sources. Never invent citations or URLs. If evidence is thin, say so. Return JSON: {"reply": string, "citationIds": string[]}.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            action: request.action ?? 'ask',
            message: request.message,
            selectedText: request.selectedText,
            lessonTitle: request.lessonTitle,
            lessonText: request.lessonText,
            learnerActivity: request.learnerActivity,
            sources: request.sources,
            history: request.history.slice(-8),
          }),
        },
      ],
    });

    try {
      const parsed = JSON.parse(completion) as { reply?: string; citationIds?: string[] };
      const citationIds = (parsed.citationIds ?? []).filter((id) => allowedIds.has(id));
      return {
        mode: 'live',
        reply: parsed.reply || completion,
        citations: citationIds.map((sourceId) => ({ sourceId })),
      };
    } catch {
      return {
        mode: 'live',
        reply: completion,
        citations: [],
      };
    }
  }

  private async generateLiveWorkspace(request: LearnRequest, research: ResearchResult): Promise<Workspace> {
    const completion = await this.ai.complete({
      json: true,
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content: `You generate a Learning Lab workspace as JSON matching the provided TypeScript-like shape.
Rules:
- Ground explanations in the supplied sources. Never invent URLs or citations.
- Only cite source ids that appear in the source list.
- Interactive components must use one of: binary-converter, math-graph, sorting-visualizer, flashcards, multiple-choice, drawing-canvas.
- Never include JavaScript.
- provenance must be "live".
- Include 3 chapters and 2 lessons each when possible.
- Include KaTeX in paragraph text with $...$ or math blocks when the topic needs it.
- If sources are insufficient, say so in generationNotes and evidenceFlags.`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            request,
            sources: research.sources,
            evidenceFlags: research.evidenceFlags,
            notes: research.notes,
            sourceBrief: sourceBrief(research.sources),
            requiredShape: {
              title: 'string',
              topic: 'string',
              summary: 'string',
              chapters: 'Chapter[]',
              interactives: 'Record<string, InteractiveSpec>',
            },
          }),
        },
      ],
    });

    const raw = JSON.parse(completion) as Partial<Workspace>;
    const createdAt = nowIso();
    const allowed = new Set(research.sources.map((source) => source.id));

    const workspace: Workspace = {
      id: createId('ws'),
      title: raw.title || request.topic,
      topic: request.topic,
      provenance: 'live',
      summary: raw.summary || `Live curriculum for ${request.topic}`,
      personalization: request.personalization,
      chapters: (raw.chapters ?? []).map((chapter) => ({
        ...chapter,
        id: chapter.id || createId('ch'),
        lessons: (chapter.lessons ?? []).map((lesson) => ({
          ...lesson,
          id: lesson.id || createId('ls'),
          blocks: (lesson.blocks ?? []).map((block) => {
            if (block.type === 'citations') {
              return { ...block, sourceIds: block.sourceIds.filter((id) => allowed.has(id)) };
            }
            if (block.type === 'quote' && block.sourceId && !allowed.has(block.sourceId)) {
              return { ...block, sourceId: undefined };
            }
            return block;
          }),
        })),
      })),
      sources: research.sources,
      evidenceFlags: [...research.evidenceFlags, ...(raw.evidenceFlags ?? [])],
      uploads: (request.documents ?? []).map((document) => ({
        id: createId('up'),
        name: document.name,
        mimeType: document.mimeType,
        size: document.textExcerpt?.length ?? 0,
        textExcerpt: document.textExcerpt,
        addedAt: createdAt,
      })),
      links: (request.links ?? []).map((url) => ({
        id: createId('ln'),
        url,
        addedAt: createdAt,
      })),
      interactives: raw.interactives ?? {},
      createdAt,
      updatedAt: createdAt,
      generationNotes: [
        'Live AI-generated curriculum grounded in retrieved sources.',
        ...research.notes,
        ...(raw.generationNotes ?? []),
      ],
    };

    if (workspace.chapters.length === 0) {
      throw new Error('Live generation produced no chapters');
    }

    return workspace;
  }
}
