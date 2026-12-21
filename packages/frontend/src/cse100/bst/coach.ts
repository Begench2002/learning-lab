import type { Context } from './tutor';

type Model = {
  availability(): Promise<string>;
  create(): Promise<{ prompt(input: string): Promise<string>; destroy(): void }>;
};
function engine() {
  return (window as Window & { LanguageModel?: Model }).LanguageModel;
}
export async function hasDeviceAI() {
  try {
    return (await engine()?.availability()) === 'available';
  } catch {
    return false;
  }
}

// Only use an already installed browser model. Never initiate a download.
export async function onDevice(context: Context, question: string) {
  const model = engine();
  if (!model || !(await hasDeviceAI())) return null;
  const session = await model.create();
  try {
    return (
      await session.prompt(
        [
          'Tutor a student in binary search tree lookup in C++. Use no more than three sentences.',
          'The tree is key → (left child, right child). actual describes the selected branch from node or is null when none has been chosen.',
          'Use only the following exercise data. Explain one comparison at the current pointer, then ask a prediction question. Do not give the entire code.',
          JSON.stringify(context),
          question,
        ].join('\n'),
      )
    ).trim();
  } finally {
    session.destroy();
  }
}
