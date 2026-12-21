import { direction, lookup, tree } from './search';
import type { Context } from './tutor';

function descendant(parent: number, child: number): boolean {
  if (parent === child) return true;
  const n = lookup(parent);
  const next = n?.[direction(child, parent)];
  return next != null && descendant(next, child);
}

type Props = {
  context: Context;
  empty: boolean;
  selected: number | null;
  pick?: (key: number) => void;
  reveal: boolean;
  footer: string;
};

export function Diagram({ context: c, empty, selected, pick, reveal, footer }: Props) {
  const here = lookup(c.node);
  const matched = here?.key === c.target;
  const expected = here && !matched ? direction(c.target, here.key) : null;
  const branch = here && expected ? here[expected] : null;
  const actual = here && (c.actual === 'left' || c.actual === 'right') ? here[c.actual] : null;
  const wrong = selected ?? (actual !== branch ? actual : null);
  const path = c.path;
  const active = (key: number) => c.node !== null && descendant(c.node, key);
  return (
    <div className="bst-board">
      <div className="bst-boardbar">
        <span>
          <i className="bst-target" aria-hidden="true" /> Find <b>{c.target}</b>
        </span>
        <code>p {c.node === null ? '= nullptr' : '→ ' + c.node}</code>
      </div>
      <div className="bst-plot">
        {empty ? (
          <div className="bst-empty">
            <code>root = nullptr</code>
            <span>No node to inspect</span>
          </div>
        ) : (
          <>
            <svg width="100%" height="100%" aria-hidden="true">
              {tree.flatMap((n) =>
                [n.left, n.right].map((id) => {
                  const child = lookup(id);
                  if (!child) return null;
                  const current = n.key === c.node;
                  const step = path.indexOf(n.key);
                  const visited = step !== -1 && path[step + 1] === id;
                  const error = current && id === wrong;
                  const next = current && id === branch && reveal;
                  return (
                    <line
                      key={id}
                      x1={n.x + '%'}
                      x2={child.x + '%'}
                      y1={n.y + '%'}
                      y2={child.y + '%'}
                      className={
                        error
                          ? 'bad'
                          : next
                            ? 'next'
                            : visited
                              ? 'taken'
                              : active(n.key)
                                ? ''
                                : 'dim'
                      }
                    />
                  );
                }),
              )}
            </svg>
            {tree.map((n) => {
              const k = n.key;
              const current = k === c.node;
              const highlight = branch === k && reveal;
              const visited = path.includes(k);
              const dim =
                !visited && (!active(k) || (reveal && branch !== null && !descendant(branch, k)));
              const role = current
                ? 'current node'
                : wrong === k
                  ? 'incorrect choice'
                  : visited
                    ? 'visited'
                    : dim
                      ? 'outside the search'
                      : 'node';
              return (
                <button
                  type="button"
                  key={k}
                  disabled={!pick}
                  onClick={() => pick?.(k)}
                  className={[
                    'bst-node',
                    current ? 'current' : '',
                    visited ? 'seen' : '',
                    highlight ? 'correct' : '',
                    dim ? 'dim' : '',
                    wrong === k ? 'bad' : '',
                  ].join(' ')}
                  aria-label={`Node ${k}, ${role}`}
                  style={{ left: n.x + '%', top: n.y + '%' }}
                >
                  {k}
                  {current && (
                    <span aria-hidden="true" className="bst-marker">
                      {matched ? '✓' : 'p'}
                    </span>
                  )}
                </button>
              );
            })}
            {c.node === null && <span className="bst-null">p = nullptr</span>}
          </>
        )}
      </div>
      <div className="bst-route" aria-label="Path so far">
        <span>Path</span>
        {[...path, ...(c.node === null ? ['∅'] : [])].map((k, i) => (
          <span key={i}>
            {i > 0 && <i>→</i>}
            <b>{k}</b>
          </span>
        ))}
      </div>
      <div className="bst-caption" aria-live="polite">
        {footer}
      </div>
    </div>
  );
}
