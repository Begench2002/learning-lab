import { useEffect, useState } from 'react';
import type { FlashcardsSpec } from '@learning-lab/shared';
import { getMastery, saveMastery } from '../storage/db';

export function Flashcards({
  spec,
  workspaceId,
  lessonId,
}: {
  spec: FlashcardsSpec;
  workspaceId: string;
  lessonId: string;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mastery, setMastery] = useState<Record<string, 'new' | 'learning' | 'mastered'>>({});
  const card = spec.cards[index];

  useEffect(() => {
    getMastery(workspaceId, spec.id).then((rows) => {
      setMastery(Object.fromEntries(rows.map((row) => [row.cardId, row.status])));
    });
  }, [workspaceId, spec.id]);

  async function mark(status: 'learning' | 'mastered') {
    await saveMastery({
      workspaceId,
      lessonId,
      componentId: spec.id,
      cardId: card.id,
      status,
      updatedAt: new Date().toISOString(),
    });
    setMastery((current) => ({ ...current, [card.id]: status }));
    setFlipped(false);
    setIndex((current) => (current + 1) % spec.cards.length);
  }

  const masteredCount = Object.values(mastery).filter((status) => status === 'mastered').length;

  return (
    <section className="panel p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="muted text-sm uppercase tracking-wide">Flashcards</p>
          <h3 className="text-xl">{spec.title ?? 'Practice cards'}</h3>
        </div>
        <div className="muted text-sm">
          {masteredCount}/{spec.cards.length} mastered
        </div>
      </div>
      <button className="flashcard" onClick={() => setFlipped((value) => !value)}>
        <span aria-live="polite">
          {flipped ? (
            <span className="flashcard-face" key="back">
              <span className="text-2xl">{card.meaning}</span>
              {card.pronunciation && <span className="muted mt-3">{card.pronunciation}</span>}
              {card.notes && <span className="muted mt-2 text-sm">{card.notes}</span>}
              <span className="sr-only">Show front</span>
            </span>
          ) : (
            <span className="flashcard-face" key="front">
              <span className="deva">{card.script || card.front}</span>
              {card.transliteration && <span className="muted mt-3">{card.transliteration}</span>}
              <span className="sr-only">Show answer</span>
            </span>
          )}
        </span>
      </button>
      <div className="flashcard-controls flex flex-wrap gap-2">
        <button
          className="btn"
          onClick={() => {
            setFlipped(false);
            setIndex((current) => (current - 1 + spec.cards.length) % spec.cards.length);
          }}
        >
          Previous
        </button>
        <button className="btn" onClick={() => setFlipped((value) => !value)}>
          Flip
        </button>
        <button className="btn" onClick={() => mark('learning')}>
          Still learning
        </button>
        <button className="btn btn-primary" onClick={() => mark('mastered')}>
          I know this
        </button>
      </div>
      <p className="muted text-sm">
        Card {index + 1} of {spec.cards.length} · status: {mastery[card.id] ?? 'new'}
      </p>
    </section>
  );
}
