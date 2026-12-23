import { useState } from 'react';
import { keys } from './traces';
import { buildTree, searchState } from './model';

const decks = [
  { values: [3, 8, 12, 17, 23, 29, 36], goal: 23 },
  { values: [2, 6, 11, 18, 25, 27, 39], goal: 6 },
  { values: [1, 7, 14, 20, 28, 35, 46], goal: 46 },
  { values: [5, 13, 16, 21, 30, 37, 42], goal: 5 },
];
const chains = ['CBFEAD', 'DFABEC', 'EBDCAF', 'ACFDBE'];
const letters = 'ABCDEF';
const values = [46, 12, 73, 28, 95, 61];

export function Challenge({ index, solved }: { index: number; solved: () => void }) {
  const [round, setRound] = useState(0);
  const [moves, setMoves] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [mistake, setMistake] = useState(false);
  const { values: deck, goal } = decks[round];
  const { low, high, mid } = searchState(deck, goal, moves);
  const chain = chains[round];
  const position = [3, 4, 2, 5][round];
  const current = chain[moves.length];
  const { nodes, depth } = buildTree(moves);
  const finished =
    index === 0
      ? moves.at(-1) === deck.indexOf(goal)
      : index === 1
        ? moves.length === position + 1
        : nodes.length === 7 && depth === 3;
  const last = nodes.at(-1);
  const probes = revealed ? [...moves, mid] : moves;
  function say(msg: string, error = false) {
    setNote(msg);
    setMistake(error);
  }
  function change(next: number[], msg = '') {
    setMoves(next);
    setRevealed(false);
    say(msg);
  }
  function win(next: number[], msg: string) {
    change(next, msg);
    solved();
  }
  function turn(i: number) {
    if (i !== mid) {
      const left = i - low,
        right = high - i;
      say(
        `That splits the remaining cards into groups of ${left} and ${right}. Try leaving the same number on both sides.`,
        true,
      );
      return;
    }
    if (deck[i] === goal) {
      win(
        [...moves, i],
        `Found ${goal} in ${moves.length + 1} checks! Starting at the left would take ${i + 1}. Each miss let you rule out a whole group because the cards are sorted.`,
      );
    } else {
      setRevealed(true);
      say('');
    }
  }
  function choose(side: 'left' | 'right') {
    const smaller = goal < deck[mid];
    if ((side === 'left') !== smaller) {
      say(
        `Every card on the ${side} is ${smaller ? 'greater' : 'less'} than ${deck[mid]}. Could ${goal} be there? Try the other side.`,
        true,
      );
      return;
    }
    change(
      [...moves, mid],
      `Yes. ${goal} is ${smaller ? 'less' : 'greater'} than ${deck[mid]}. That leaves ${high - mid} possible ${high - mid === 1 ? 'card' : 'cards'}.`,
    );
  }
  function visit(i: number) {
    if (letters[i] !== current) {
      say(
        moves.length
          ? `Check the arrow on ${chain[moves.length - 1]}. It points to address ${current}, even if another box looks closer.`
          : `Start at the head. Its address is ${current}. The boxes are scattered in memory.`,
        true,
      );
      return;
    }
    if (moves.length === position)
      win(
        [...moves, i],
        `Index ${position} holds ${values[i]}. You visited ${position + 1} nodes but followed only ${position} arrows. A vector can jump straight to that index because its items sit side by side.`,
      );
    else
      change(
        [...moves, i],
        `You reached index ${moves.length}. Read the next address in ${current} to find index ${moves.length + 1}.`,
      );
  }
  function insert(key: number) {
    const next = [...moves, key];
    const result = buildTree(next);
    const node = result.nodes.at(-1)!;
    if (next.length === 7 && result.depth === 3)
      win(
        next,
        'Seven keys in three levels! Every search now takes at most three visits. Insert the same keys in ascending order to see why shape matters.',
      );
    else
      change(
        next,
        result.depth > 3
          ? `This tree needs ${result.depth} levels. Undo until the extra level disappears, or reset and split the keys evenly at each branch.`
          : node.parent
            ? `${key} is ${key < node.parent ? 'smaller' : 'larger'} than ${node.parent}, so it lands on the ${key < node.parent ? 'left' : 'right'} at level ${node.level}.`
            : `${key} becomes the root. It leaves ${key - 1} smaller keys and ${7 - key} larger ones. Each side can fit three more keys in two levels.`,
      );
  }
  const question = [
    revealed
      ? `Which side could still contain ${goal}?`
      : high === low
        ? 'Turn over the last card.'
        : 'Tap the middle card in the remaining group.',
    moves.length
      ? `Follow the arrow from ${chain[moves.length - 1]}.`
      : 'Tap the head node to begin.',
    !moves.length
      ? 'Choose the first key to make it the root.'
      : moves.length === 7
        ? 'Can you build a shorter tree?'
        : 'Tap another key to insert it.',
  ][index];
  const hint = [
    revealed
      ? `Is ${goal} smaller or larger than ${deck[mid]}? Smaller keys are on the left.`
      : `The range runs from position ${low + 1} to ${high + 1}. Count ${mid - low} cards in from the left, then turn over the next one.`,
    `Look for the box labeled ${current}. The large number inside it is the stored value.`,
    !moves.length || moves[0] !== 4
      ? 'Start with 4. It leaves room for three keys on each side.'
      : 'Insert 2 and 6 before the outer keys. They split each side into two smaller groups.',
  ][index];
  return (
    <section className="workbench">
      <div className="activity">
        <div className="bench-top">
          <span>{['Binary search', 'Linked list', 'Binary search tree'][index]}</span>
          <span>
            {
              [
                probes.length + (probes.length === 1 ? ' check' : ' checks'),
                moves.length + (moves.length === 1 ? ' node visited' : ' nodes visited'),
                depth + ' / 3 levels',
              ][index]
            }
          </span>
        </div>
        <h2>{[`Find ${goal}`, `Read index ${position}`, 'Fit 7 keys in 3 levels'][index]}</h2>
        {index === 0 ? (
          <>
            <p>
              These cards increase from left to right. Find the target in three checks or fewer.
            </p>
            <div className="deck">
              {deck.map((v, i) => {
                const open = finished || moves.includes(i) || (revealed && i === mid);
                const out = i < low || i > high;
                return (
                  <button
                    key={i}
                    className={
                      finished && v === goal ? 'winner' : out ? 'out' : open ? 'turned' : ''
                    }
                    aria-label={`Card ${i + 1}, ${open ? v : out ? 'ruled out' : 'hidden'}`}
                    disabled={finished || out || revealed}
                    onClick={() => turn(i)}
                  >
                    <span>{open ? v : out ? '×' : '?'}</span>
                    <small>{i + 1}</small>
                  </button>
                );
              })}
            </div>
            {revealed && (
              <div className="directions">
                <button onClick={() => choose('left')}>← Keep left</button>
                <button onClick={() => choose('right')}>Keep right →</button>
              </div>
            )}
            <div className="route-log">
              {probes.length
                ? 'Checked  ' + probes.map((i) => deck[i]).join(' → ')
                : 'Positions 1–7   ·   Values hidden'}
            </div>
          </>
        ) : index === 1 ? (
          <>
            <p>
              Head = {chain[0]}. Start counting at 0. Each node holds a value and the address of the
              next node.
            </p>
            <div className="addresses">
              {[...letters].map((letter, i) => {
                const at = chain.indexOf(letter);
                return (
                  <button
                    key={letter}
                    onClick={() => visit(i)}
                    disabled={finished || moves.includes(i)}
                    className={moves.at(-1) === i ? 'winner' : moves.includes(i) ? 'turned' : ''}
                  >
                    <small>
                      {letter} {moves.includes(i) && '· i = ' + at}
                    </small>
                    <strong>{values[i]}</strong>
                    <span>→ {chain[at + 1] || 'end'}</span>
                  </button>
                );
              })}
            </div>
            <div className="route-log">
              Head → {moves.map((i) => letters[i]).join(' → ') || '?'}
            </div>
          </>
        ) : (
          <>
            <p>
              Smaller keys go left, larger keys go right. Your insertion order decides the shape.
            </p>
            <div className="branch-zone" style={{ height: Math.max(depth, 3) * 51 }}>
              {!moves.length && (
                <div className="empty-tree" aria-hidden="true">
                  {[4, 2, 6, 1, 3, 5, 7].map((k) => (
                    <span
                      key={k}
                      style={{ left: k * 12.5 + '%', top: (k === 4 ? 0 : k % 2 ? 2 : 1) * 51 + 25 }}
                    >
                      {k === 4 ? '?' : ''}
                    </span>
                  ))}
                </div>
              )}
              <svg width="100%" height="100%" aria-hidden="true">
                {nodes.map(
                  (n) =>
                    n.parent && (
                      <line
                        key={n.key}
                        x1={n.parent * 12.5 + '%'}
                        x2={n.key * 12.5 + '%'}
                        y1={(n.level - 2) * 51 + 25}
                        y2={(n.level - 1) * 51 + 25}
                        stroke="#87b5d4"
                        strokeWidth="2"
                      />
                    ),
                )}
              </svg>
              {nodes.map((n) => (
                <span
                  key={n.key}
                  className={n === last ? 'winner' : ''}
                  style={{ left: n.key * 12.5 + '%', top: (n.level - 1) * 51 + 25 }}
                  aria-label={`${n.key}, level ${n.level}, ${n.parent ? 'child of ' + n.parent : 'root'}`}
                >
                  {n.key}
                </span>
              ))}
            </div>
            <div className="keybank">
              {keys.map((k) => (
                <button
                  key={k}
                  disabled={moves.includes(k)}
                  onClick={() => insert(k)}
                  aria-label={'Insert ' + k}
                >
                  {k}
                </button>
              ))}
            </div>
            <div className="route-log">
              Order &nbsp; {moves.join(' → ') || 'Choose a key below the tree'}
            </div>
          </>
        )}
      </div>
      <div className="coach">
        <strong className="lab-label">{finished ? 'SOLVED' : 'YOUR MOVE'}</strong>
        <div aria-live="polite">
          <h3>{finished ? 'You did it.' : question}</h3>
          <p className={mistake ? 'retry' : ''}>
            {note ||
              [
                revealed
                  ? `You uncovered ${deck[mid]}. Compare it with ${goal} before you discard a half.`
                  : 'Why the middle? If you miss, you can discard the middle card and everything on one side.',
                'The address is the letter at the top. The arrow tells you where to go next.',
                'The root counts as level one. Try to leave the same amount of space for smaller and larger keys.',
              ][index]}
          </p>
        </div>
        <div className="bench-actions">
          {finished ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                setRound((round + 1) % decks.length);
                change([]);
              }}
            >
              {index === 2 ? 'Build again' : 'New challenge'}
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => say(hint)}>
              Hint
            </button>
          )}
          <button
            className="btn"
            disabled={!moves.length && !revealed}
            onClick={() => change(revealed ? moves : moves.slice(0, -1))}
          >
            Undo
          </button>
          <button className="btn" onClick={() => change([])}>
            Reset
          </button>
        </div>
      </div>
    </section>
  );
}
