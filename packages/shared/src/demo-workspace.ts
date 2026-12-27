import { createId, nowIso } from './ids.js';
import type { LearnRequest, ResearchSource, Workspace } from './types.js';

export function createDemoWorkspace(
  request: LearnRequest,
  sources: ResearchSource[] = [],
  notes: string[] = [],
): Workspace {
  const topic = request.topic.trim();
  const title = topic.length > 72 ? `${topic.slice(0, 69)}…` : topic;
  const createdAt = nowIso();
  const hasMaterial = !!(request.links?.length || request.documents?.length || sources.length);
  const sourceStep = hasMaterial
    ? 'Open one of your course materials and find a short example you can check.'
    : 'Choose a worked example from a textbook, instructor or reference you trust.';
  const cardsId = createId('cards');
  const quizId = createId('quiz');
  const drawId = createId('draw');

  const workspace: Workspace = {
    id: createId('ws'),
    title,
    topic,
    provenance: 'demo',
    summary:
      'Use your own material to set a question, reconstruct an example and check what you remember. This demo is a study plan you can edit.',
    personalization: request.personalization,
    chapters: [
      {
        id: createId('ch'),
        title: 'Choose a question',
        summary: 'Set a goal you can check at the end of a study session.',
        objectives: ['Name the idea you want to explain', 'Identify a source to check your answer'],
        estimatedMinutes: 10,
        prerequisites: [],
        lessons: [
          {
            id: createId('ls'),
            title: `What do you want to understand about ${title}?`,
            summary: 'Write one question and your best first answer in Lesson notes.',
            objectives: ['Make your answer specific enough to test'],
            estimatedMinutes: 10,
            prerequisites: [],
            interactiveIds: [quizId],
            blocks: [
              { type: 'heading', level: 2, text: 'Make the question specific' },
              {
                type: 'paragraph',
                text: 'Which part could you demonstrate to a classmate? Pick one idea and give an example. Write down the part you are least sure of.',
              },
              {
                type: 'callout',
                tone: 'note',
                title: 'Find a reference',
                text:
                  sourceStep +
                  ' Record the page, section or link beside your question so you can find it again.',
              },
              { type: 'interactive', componentId: quizId },
            ],
          },
        ],
      },
      {
        id: createId('ch'),
        title: 'Work through an example',
        summary: 'Predict each step, then try a small change.',
        objectives: ['Explain a decision', 'Check where a prediction differs from the example'],
        estimatedMinutes: 20,
        prerequisites: ['Your study question'],
        lessons: [
          {
            id: createId('ls'),
            title: 'Rebuild the example',
            summary: 'Hide the next step and predict it before you look.',
            objectives: ['Describe why one step follows another', 'Check a second example'],
            estimatedMinutes: 20,
            prerequisites: [],
            interactiveIds: [drawId],
            blocks: [
              { type: 'paragraph', text: sourceStep },
              {
                type: 'list',
                ordered: true,
                items: [
                  'Write the starting point. Sketch the next step or type it in Lesson notes.',
                  'Compare it with the source. Circle or describe the first difference.',
                  'Change one detail. What else would have to change, and why?',
                ],
              },
              { type: 'interactive', componentId: drawId },
            ],
          },
        ],
      },
      {
        id: createId('ch'),
        title: 'Practice from memory',
        summary: 'Try again with your notes closed, then compare.',
        objectives: ['Identify a gap in your explanation', 'Decide what to revisit'],
        estimatedMinutes: 10,
        prerequisites: ['A worked example'],
        lessons: [
          {
            id: createId('ls'),
            title: 'Explain it to a classmate',
            summary: 'Answer each prompt from memory. Flip the card for a way to check yourself.',
            objectives: ['Explain the idea and give an example without looking'],
            estimatedMinutes: 10,
            prerequisites: [],
            interactiveIds: [cardsId],
            blocks: [
              { type: 'interactive', componentId: cardsId },
              { type: 'heading', level: 2, text: 'Choose what to revisit' },
              {
                type: 'paragraph',
                text: 'Open the Notebook and compare your explanation with your original answer. Save one follow-up question for tomorrow.',
              },
            ],
          },
        ],
      },
    ],
    sources,
    evidenceFlags: sources.length
      ? []
      : [
          {
            kind: 'insufficient',
            claim: topic,
            detail:
              'This plan has no verified subject sources. Check your answers against your course materials.',
            sourceIds: [],
          },
        ],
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
    interactives: {
      [cardsId]: {
        type: 'flashcards',
        id: cardsId,
        title: 'Recall prompts',
        cards: [
          {
            id: 'c1',
            front: 'What is the main idea?',
            meaning: 'Explain the idea in a sentence. Check the key terms against your source.',
          },
          {
            id: 'c2',
            front: 'How does the example work?',
            meaning: 'Trace the steps in order. Check the first step you had to guess.',
          },
          {
            id: 'c3',
            front: 'What if one detail changed?',
            meaning: 'Try a different example. Identify which rule still applies and what changes.',
          },
        ],
      },
      [quizId]: {
        type: 'multiple-choice',
        id: quizId,
        title: 'Starter check',
        questions: [
          {
            id: 'q1',
            prompt: 'How could you tell whether you understand an example?',
            choices: [
              'The explanation looks familiar when I read it.',
              'I can predict the next step and explain why it follows.',
              'I have copied all the steps into my notes.',
            ],
            correctIndex: 1,
            hints: ['Which choice asks you to use the idea with the next step hidden?'],
            explanation:
              'A prediction gives you something to check. Explain your reasoning before revealing the next step.',
          },
        ],
      },
      [drawId]: {
        type: 'drawing-canvas',
        id: drawId,
        title: 'Sketch the example',
        prompt: 'Draw the starting point, your prediction and the step you want to verify.',
        background: 'lined',
      },
    },
    createdAt,
    updatedAt: createdAt,
    generationNotes: ['Demo workspace generated locally without live AI.', ...notes],
  };

  return workspace;
}
