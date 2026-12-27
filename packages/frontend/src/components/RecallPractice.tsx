import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { Dialog } from './Dialog';

export function RecallPractice({
  cards,
  close,
}: {
  cards: { course: string; title: string; body: string }[];
  close: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [show, setShow] = useState(false);
  const card = cards[index];
  function start(next: number) {
    setIndex(next);
    setAnswer('');
    setShow(false);
  }
  return (
    <Dialog title="Recall practice" onClose={close} className="recall-dialog">
      <div className="recall-progress">
        <span>{card.course}</span>
        <span>
          {index + 1} of {cards.length}
        </span>
      </div>
      <h3>{card.title}</h3>
      {!show ? (
        <>
          <p className="dialog-info">
            What was the main idea? Explain it in your own words or say it aloud before checking.
          </p>
          <textarea
            aria-label="Your recall"
            className="textarea"
            rows={4}
            placeholder="Try from memory…"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <p className="muted text-sm mt-2">
            This answer stays here and disappears after this card.
          </p>
          <div className="dialog-actions">
            <button className="btn btn-primary" onClick={() => setShow(true)}>
              Show my note
            </button>
          </div>
        </>
      ) : (
        <>
          {answer.trim() && (
            <>
              <strong>Your recall</strong>
              <p className="recall-body">{answer}</p>
            </>
          )}
          <strong>Your saved note</strong>
          <p className="recall-body">{card.body}</p>
          <p className="muted">
            Which detail would you add or change? Check anything uncertain against your course
            material.
          </p>
          <div className="dialog-actions">
            <button className="btn" onClick={() => start(index)}>
              <RotateCcw />
              Try again
            </button>
            {index + 1 < cards.length ? (
              <button className="btn btn-primary" onClick={() => start(index + 1)}>
                Next note
                <ArrowRight />
              </button>
            ) : (
              <button className="btn btn-primary" onClick={close}>
                Finish review
              </button>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
