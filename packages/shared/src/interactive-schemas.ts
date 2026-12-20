import { z } from 'zod';

export const binaryConverterSchema = z.object({
  type: z.literal('binary-converter'),
  id: z.string().min(1),
  title: z.string().optional(),
  bitWidth: z.union([z.literal(4), z.literal(8), z.literal(16)]).default(8),
  initialValue: z.number().int().optional(),
  showTwosComplement: z.boolean().default(true),
});

export const mathGraphParameterSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  default: z.number(),
});

export const mathGraphSchema = z.object({
  type: z.literal('math-graph'),
  id: z.string().min(1),
  title: z.string().optional(),
  expression: z.enum(['amdahl', 'linear', 'quadratic', 'sine', 'exponential']),
  equationLatex: z.string().min(1),
  xLabel: z.string().min(1),
  yLabel: z.string().min(1),
  xMin: z.number(),
  xMax: z.number(),
  parameters: z.array(mathGraphParameterSchema).min(1),
});

export const sortingVisualizerSchema = z.object({
  type: z.literal('sorting-visualizer'),
  id: z.string().min(1),
  title: z.string().optional(),
  algorithm: z.enum(['bubble', 'insertion', 'selection', 'merge']).default('bubble'),
  initialArray: z.array(z.number().finite()).min(2).max(24).optional(),
});

export const flashcardSchema = z.object({
  id: z.string().min(1),
  front: z.string().min(1),
  script: z.string().optional(),
  transliteration: z.string().optional(),
  meaning: z.string().min(1),
  pronunciation: z.string().optional(),
  notes: z.string().optional(),
});

export const flashcardsSchema = z.object({
  type: z.literal('flashcards'),
  id: z.string().min(1),
  title: z.string().optional(),
  cards: z.array(flashcardSchema).min(1),
});

export const multipleChoiceQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  choices: z.array(z.string().min(1)).min(2).max(6),
  correctIndex: z.number().int().nonnegative(),
  hints: z.array(z.string()).default([]),
  explanation: z.string().min(1),
});

export const multipleChoiceSchema = z.object({
  type: z.literal('multiple-choice'),
  id: z.string().min(1),
  title: z.string().optional(),
  questions: z.array(multipleChoiceQuestionSchema).min(1),
});

export const drawingCanvasSchema = z.object({
  type: z.literal('drawing-canvas'),
  id: z.string().min(1),
  title: z.string().optional(),
  prompt: z.string().optional(),
  background: z.enum(['blank', 'grid', 'lined']).default('blank'),
});

export const interactiveSpecSchema = z
  .discriminatedUnion('type', [
    binaryConverterSchema,
    mathGraphSchema,
    sortingVisualizerSchema,
    flashcardsSchema,
    multipleChoiceSchema,
    drawingCanvasSchema,
  ])
  .superRefine((value, ctx) => {
    if (value.type !== 'multiple-choice') return;
    value.questions.forEach((question, index) => {
      if (question.correctIndex >= question.choices.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `correctIndex out of range for question ${question.id}`,
          path: ['questions', index, 'correctIndex'],
        });
      }
    });
  });

export type BinaryConverterSpec = z.infer<typeof binaryConverterSchema>;
export type MathGraphSpec = z.infer<typeof mathGraphSchema>;
export type SortingVisualizerSpec = z.infer<typeof sortingVisualizerSchema>;
export type FlashcardsSpec = z.infer<typeof flashcardsSchema>;
export type MultipleChoiceSpec = z.infer<typeof multipleChoiceSchema>;
export type DrawingCanvasSpec = z.infer<typeof drawingCanvasSchema>;
export type InteractiveSpec = z.infer<typeof interactiveSpecSchema>;

export const INTERACTIVE_TYPES = [
  'binary-converter',
  'math-graph',
  'sorting-visualizer',
  'flashcards',
  'multiple-choice',
  'drawing-canvas',
] as const;

export type InteractiveType = (typeof INTERACTIVE_TYPES)[number];

export function parseInteractiveSpec(input: unknown): InteractiveSpec {
  return interactiveSpecSchema.parse(input);
}

export function safeParseInteractiveSpec(input: unknown) {
  return interactiveSpecSchema.safeParse(input);
}

export function validateInteractiveMap(input: Record<string, unknown>): {
  valid: Record<string, InteractiveSpec>;
  errors: Array<{ id: string; message: string }>;
} {
  const valid: Record<string, InteractiveSpec> = {};
  const errors: Array<{ id: string; message: string }> = [];
  for (const [id, spec] of Object.entries(input)) {
    const parsed = interactiveSpecSchema.safeParse(spec);
    if (parsed.success) {
      valid[id] = parsed.data;
    } else {
      errors.push({ id, message: parsed.error.issues.map((issue) => issue.message).join('; ') });
    }
  }
  return { valid, errors };
}
