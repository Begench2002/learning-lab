import {
  createId,
  nowIso,
  type LearnRequest,
  type ResearchSource,
  type Workspace,
} from '@learning-lab/shared';

export function createDemoWorkspace(
  request: LearnRequest,
  sources: ResearchSource[] = [],
  notes: string[] = [],
): Workspace {
  const topic = request.topic.trim();
  const title = topic.length > 72 ? `${topic.slice(0, 69)}…` : topic;
  const createdAt = nowIso();
  const binaryId = createId('bin');
  const graphId = createId('graph');
  const sortId = createId('sort');
  const cardsId = createId('cards');
  const quizId = createId('quiz');
  const drawId = createId('draw');

  const workspace: Workspace = {
    id: createId('ws'),
    title,
    topic,
    provenance: 'demo',
    summary: `A local starter workspace for “${topic}”. Live research and generation were unavailable, so this curriculum is a clearly labeled offline scaffold.`,
    personalization: request.personalization,
    chapters: [
      {
        id: createId('ch'),
        title: 'Orient to the topic',
        summary: 'Clarify what you already know and what you want to be able to do.',
        objectives: ['State the learning goal in your own words', 'Collect the sources you already have'],
        estimatedMinutes: 25,
        prerequisites: [],
        lessons: [
          {
            id: createId('ls'),
            title: `What “${title}” means for you`,
            summary: 'Turn the request into a concrete study target.',
            objectives: ['Write a one-sentence learning goal', 'List three questions you want answered'],
            estimatedMinutes: 15,
            prerequisites: [],
            interactiveIds: [drawId, quizId],
            blocks: [
              { type: 'heading', level: 2, text: 'Start from the question you asked' },
              {
                type: 'paragraph',
                text: `You asked to learn: ${topic}. This demo lesson is generated locally because live OpenAI and Exa credentials are not configured. It does not invent citations. Use the canvas to write what you already know, then list the questions a good first chapter should answer.`,
              },
              {
                type: 'callout',
                tone: 'warning',
                title: 'Demo content',
                text: 'This workspace is labeled Demo. Configure OPENAI_API_KEY and EXA_API_KEY on the server to generate a researched live curriculum.',
              },
              { type: 'interactive', componentId: drawId },
              { type: 'interactive', componentId: quizId },
            ],
          },
        ],
      },
      {
        id: createId('ch'),
        title: 'Core ideas and representations',
        summary: 'Practice the kinds of interactive tools this platform uses for technical topics.',
        objectives: ['Inspect a representation interactively', 'Watch a process unfold step by step'],
        estimatedMinutes: 35,
        prerequisites: ['Orient to the topic'],
        lessons: [
          {
            id: createId('ls'),
            title: 'Interactive study tools',
            summary: 'Use the binary converter, graph, and sorting visualizer as study instruments.',
            objectives: ['Manipulate a representation', 'Describe what changed when you moved a parameter'],
            estimatedMinutes: 35,
            prerequisites: ['What the topic means for you'],
            interactiveIds: [binaryId, graphId, sortId],
            blocks: [
              { type: 'heading', level: 2, text: 'Learn by changing the model' },
              {
                type: 'paragraph',
                text: 'Even in demo mode, the interactive engine is real. Toggle bits, move a parameter on a graph, and step through a sort. These components accept only validated JSON — never arbitrary generated JavaScript.',
              },
              {
                type: 'math',
                latex: 'S(n) = \\dfrac{1}{(1-p) + p/n}',
              },
              { type: 'interactive', componentId: binaryId },
              { type: 'interactive', componentId: graphId },
              { type: 'interactive', componentId: sortId },
            ],
          },
        ],
      },
      {
        id: createId('ch'),
        title: 'Practice and review',
        summary: 'Use flashcards and a short quiz to check whether the first pass stuck.',
        objectives: ['Self-assess recall', 'Write a next-step study plan'],
        estimatedMinutes: 20,
        prerequisites: ['Core ideas and representations'],
        lessons: [
          {
            id: createId('ls'),
            title: 'Recall and next steps',
            summary: 'Close the starter path with retrieval practice.',
            objectives: ['Review key terms', 'Decide what a live researched lesson should cover next'],
            estimatedMinutes: 20,
            prerequisites: ['Interactive study tools'],
            interactiveIds: [cardsId],
            blocks: [
              { type: 'heading', level: 2, text: 'Retrieve, then plan' },
              {
                type: 'paragraph',
                text: `Use the flashcards to rehearse the questions you wrote in the first lesson. Then note what a researched lesson on ${topic} still needs: definitions, worked examples, and sources you can open.`,
              },
              { type: 'interactive', componentId: cardsId },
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
            detail: 'This demo workspace was created without live research. No citations were fabricated.',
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
      [binaryId]: {
        type: 'binary-converter',
        id: binaryId,
        title: 'Bit laboratory',
        bitWidth: 8,
        initialValue: 42,
        showTwosComplement: true,
      },
      [graphId]: {
        type: 'math-graph',
        id: graphId,
        title: 'Adjustable model',
        expression: 'amdahl',
        equationLatex: 'S(n) = \\dfrac{1}{(1-p) + p/n}',
        xLabel: 'n',
        yLabel: 'S(n)',
        xMin: 1,
        xMax: 32,
        parameters: [{ key: 'p', label: 'Parallel fraction p', min: 0.1, max: 0.99, step: 0.01, default: 0.7 }],
      },
      [sortId]: {
        type: 'sorting-visualizer',
        id: sortId,
        title: 'Step through a sort',
        algorithm: 'bubble',
        initialArray: [5, 1, 4, 2, 8, 3],
      },
      [cardsId]: {
        type: 'flashcards',
        id: cardsId,
        title: 'Your first questions',
        cards: [
          {
            id: 'c1',
            front: 'Goal',
            meaning: `What does success look like after studying ${topic}?`,
            notes: 'Answer in one sentence.',
          },
          {
            id: 'c2',
            front: 'Prerequisite',
            meaning: 'What do you already know that this topic depends on?',
          },
          {
            id: 'c3',
            front: 'Source',
            meaning: 'Which uploaded file or link should the first live lesson trust?',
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
            prompt: 'What should you do first in a new topic?',
            choices: [
              'Memorize every term immediately',
              'State a concrete goal and the questions you want answered',
              'Skip sources and rely on memory',
              'Generate citations without opening them',
            ],
            correctIndex: 1,
            hints: ['A useful curriculum starts from a target, not a pile of facts.'],
            explanation: 'A concrete goal and a short question list give later lessons something to answer.',
          },
        ],
      },
      [drawId]: {
        type: 'drawing-canvas',
        id: drawId,
        title: 'Study notes canvas',
        prompt: 'Write what you already know and three questions you want answered.',
        background: 'lined',
      },
    },
    createdAt,
    updatedAt: createdAt,
    generationNotes: [
      'Demo workspace generated locally without live AI.',
      ...notes,
    ],
  };

  return workspace;
}
