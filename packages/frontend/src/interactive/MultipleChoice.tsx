import { PracticeContext } from './practice';
import { useContext, useState } from 'react';
import type { MultipleChoiceSpec } from '@learning-lab/shared';
import { RichText } from '../components/RichText';

export function MultipleChoice({
  spec,
  onActivity,
}: {
  spec: MultipleChoiceSpec;
  onActivity?: (detail: string) => void;
}) {
  const register = useContext(PracticeContext);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [hintCount, setHintCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const question = spec.questions[index];
  const done = index >= spec.questions.length;

  if (done) {
    return (
      <section className="panel p-4">
        <h3 className="text-xl">{spec.title ?? 'Exercise complete'}</h3>
        <p className="mt-2">
          You answered {correctCount} of {spec.questions.length} correctly.
        </p>
      </section>
    );
  }

  const isCorrect = selected === question.correctIndex;

  return (
    <section className="panel p-4 space-y-4">
      <div>
        <p className="muted text-sm uppercase tracking-wide">Practice</p>
        <h3 className="text-xl">{spec.title ?? 'Multiple choice'}</h3>
        <p className="muted text-sm">
          Question {index + 1} of {spec.questions.length}
        </p>
      </div>
      <p className="text-lg">
        <RichText text={question.prompt} />
      </p>
      <div className="choice-list">
        {question.choices.map((choice, choiceIndex) => (
          <button
            key={choice}
            className="btn w-full text-left"
            aria-pressed={selected === choiceIndex}
            style={{
              background: selected === choiceIndex ? 'var(--accent-soft)' : undefined,
              borderColor:
                checked && choiceIndex === question.correctIndex
                  ? 'var(--accent)'
                  : checked && choiceIndex === selected
                    ? '#b23a48'
                    : undefined,
            }}
            onClick={() => {
              if (checked) return;
              setSelected(choiceIndex);
              onActivity?.(`Selected “${choice}” for “${question.prompt}”`);
              register?.(action => {
                if (action === 'hint') return question.hints[0] ?? 'Review the lesson before choosing an answer.';
                return choiceIndex === question.correctIndex
                  ? 'Correct. ' + question.explanation
                  : 'Not quite. ' + (question.hints[0] ?? 'Try a different choice.');
              });
            }}
          >
            {choice}
          </button>
        ))}
      </div>
      {hintCount > 0 && (
        <div className="rounded-2xl p-3" style={{ background: 'var(--accent-soft)' }}>
          {question.hints.slice(0, hintCount).map((hint) => (
            <p key={hint}>{hint}</p>
          ))}
        </div>
      )}
      {checked && (
        <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--line)' }}>
          <strong>{isCorrect ? 'Correct.' : 'Not quite.'}</strong> {question.explanation}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          className="btn"
          disabled={hintCount >= question.hints.length}
          onClick={() => setHintCount((count) => count + 1)}
        >
          Hint
        </button>
        {checked && !isCorrect && (
          <button
            className="btn"
            onClick={() => {
              setChecked(false);
              register?.(null);
              onActivity?.('');
              setSelected(null);
            }}
          >
            Try again
          </button>
        )}
        <button
          className="btn btn-primary"
          disabled={selected === null}
          onClick={() => {
            if (!checked) {
              setChecked(true);
              if (selected === question.correctIndex) setCorrectCount((count) => count + 1);
              onActivity?.(`Answered “${question.prompt}” with “${question.choices[selected ?? 0]}”`);
              return;
            }
            register?.(null);
            onActivity?.('');
            setIndex((current) => current + 1);
            setSelected(null);
            setChecked(false);
            setHintCount(0);
          }}
        >
          {checked ? 'Next' : 'Check answer'}
        </button>
      </div>
    </section>
  );
}
