import { safeParseInteractiveSpec, type InteractiveSpec } from '@learning-lab/shared';
import { BinaryConverter } from './BinaryConverter';
import { DrawingCanvas } from './DrawingCanvas';
import { Flashcards } from './Flashcards';
import { MathGraph } from './MathGraph';
import { MultipleChoice } from './MultipleChoice';
import { SortingVisualizer } from './SortingVisualizer';

export function renderInteractive(
  raw: unknown,
  context: { workspaceId: string; lessonId: string; onActivity?: (detail: string) => void },
) {
  const parsed = safeParseInteractiveSpec(raw);
  if (!parsed.success) {
    return (
      <div className="panel p-4">
        <strong>Interactive component rejected.</strong>
        <p className="muted">The lesson supplied invalid structured JSON. Nothing was executed.</p>
      </div>
    );
  }
  return <InteractiveView spec={parsed.data} {...context} />;
}

function InteractiveView({
  spec,
  workspaceId,
  lessonId,
  onActivity,
}: {
  spec: InteractiveSpec;
  workspaceId: string;
  lessonId: string;
  onActivity?: (detail: string) => void;
}) {
  switch (spec.type) {
    case 'binary-converter':
      return <BinaryConverter spec={spec} onActivity={onActivity} />;
    case 'math-graph':
      return <MathGraph spec={spec} />;
    case 'sorting-visualizer':
      return <SortingVisualizer spec={spec} />;
    case 'flashcards':
      return <Flashcards spec={spec} workspaceId={workspaceId} lessonId={lessonId} />;
    case 'multiple-choice':
      return <MultipleChoice spec={spec} onActivity={onActivity} />;
    case 'drawing-canvas':
      return <DrawingCanvas spec={spec} workspaceId={workspaceId} lessonId={lessonId} />;
    default:
      return null;
  }
}
