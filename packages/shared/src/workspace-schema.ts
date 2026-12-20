import { z } from 'zod';
import { interactiveSpecSchema } from './interactive-schemas.js';

export const personalizationSchema = z.object({
  university: z.string().optional(),
  courseName: z.string().optional(),
  professor: z.string().optional(),
  academicTerm: z.string().optional(),
  knowledgeLevel: z.string().optional(),
  learningObjectives: z.string().optional(),
  studyTime: z.string().optional(),
});

export const researchSourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  authors: z.string().optional(),
  publisher: z.string().optional(),
  year: z.string().optional(),
  snippet: z.string().optional(),
  passages: z.array(z.string()).optional(),
  authorityScore: z.number(),
  kind: z.enum(['uploaded', 'link', 'research']),
});

export const contentBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('heading'), level: z.union([z.literal(2), z.literal(3)]), text: z.string() }),
  z.object({ type: z.literal('paragraph'), text: z.string() }),
  z.object({ type: z.literal('math'), latex: z.string() }),
  z.object({ type: z.literal('list'), items: z.array(z.string()), ordered: z.boolean().optional() }),
  z.object({
    type: z.literal('callout'),
    tone: z.enum(['note', 'insight', 'warning']),
    title: z.string().optional(),
    text: z.string(),
  }),
  z.object({ type: z.literal('quote'), text: z.string(), sourceId: z.string().optional() }),
  z.object({ type: z.literal('interactive'), componentId: z.string() }),
  z.object({ type: z.literal('citations'), sourceIds: z.array(z.string()) }),
]);

export const lessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  objectives: z.array(z.string()),
  estimatedMinutes: z.number(),
  prerequisites: z.array(z.string()),
  blocks: z.array(contentBlockSchema),
  interactiveIds: z.array(z.string()),
});

export const chapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  objectives: z.array(z.string()),
  estimatedMinutes: z.number(),
  prerequisites: z.array(z.string()),
  lessons: z.array(lessonSchema),
});

export const workspaceSchema = z.object({
  id: z.string(),
  title: z.string(),
  topic: z.string(),
  provenance: z.enum(['sample', 'live', 'demo']),
  summary: z.string(),
  personalization: personalizationSchema.optional(),
  chapters: z.array(chapterSchema),
  sources: z.array(researchSourceSchema),
  evidenceFlags: z.array(
    z.object({
      kind: z.enum(['insufficient', 'conflict']),
      claim: z.string(),
      detail: z.string(),
      sourceIds: z.array(z.string()),
    }),
  ),
  uploads: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      mimeType: z.string(),
      size: z.number(),
      textExcerpt: z.string().optional(),
      addedAt: z.string(),
    }),
  ),
  links: z.array(
    z.object({
      id: z.string(),
      url: z.string(),
      title: z.string().optional(),
      addedAt: z.string(),
    }),
  ),
  interactives: z.record(interactiveSpecSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
  generationNotes: z.array(z.string()).optional(),
});

export const learnRequestSchema = z.object({
  topic: z.string().trim().min(1),
  personalization: personalizationSchema.optional(),
  links: z.array(z.string()).optional(),
  documents: z
    .array(
      z.object({
        name: z.string(),
        mimeType: z.string(),
        textExcerpt: z.string().optional(),
      }),
    )
    .optional(),
});

export const tutorRequestSchema = z.object({
  workspaceId: z.string(),
  lessonId: z.string(),
  message: z.string().trim().min(1),
  selectedText: z.string().optional(),
  action: z.enum(['ask', 'hint', 'explain', 'check']).optional(),
  lessonTitle: z.string(),
  lessonText: z.string(),
  sources: z.array(researchSourceSchema),
  learnerActivity: z.string().optional(),
  history: z.array(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string(),
    }),
  ),
});
