import type { Lesson, Workspace } from '@learning-lab/shared';

export function lessonPlainText(lesson: Lesson, workspace: Workspace): string {
  const parts: string[] = [lesson.title, lesson.summary, ...lesson.objectives];
  for (const block of lesson.blocks) {
    if (block.type === 'heading' || block.type === 'paragraph' || block.type === 'quote' || block.type === 'callout') {
      parts.push(block.type === 'callout' ? `${block.title ?? ''} ${block.text}` : block.text);
    }
    if (block.type === 'list') parts.push(block.items.join(' '));
    if (block.type === 'math') parts.push(block.latex);
    if (block.type === 'interactive') {
      const spec = workspace.interactives[block.componentId] as { title?: string; prompt?: string } | undefined;
      if (spec?.title) parts.push(spec.title);
      if (spec?.prompt) parts.push(spec.prompt);
    }
  }
  return parts.join('\n');
}
