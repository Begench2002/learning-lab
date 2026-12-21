import { beforeEach, describe, expect, it, vi } from 'vitest';
import { askTutor } from '../../lib/api';
import { getHelp, localHelp, type Context } from './tutor';

vi.mock('../../lib/api', () => ({ askTutor: vi.fn() }));

const state: Context = {
  stage: 'code',
  target: 7,
  node: 4,
  left: 2,
  right: 9,
  actual: 'left',
  expression: 'key > p->key ? p->left : p->right',
  path: [12, 4],
  problem: 'Wrong turn',
  tree: '4 has children 2 and 9',
};

describe('interactive BST tutor', () => {
  beforeEach(() => vi.resetAllMocks());

  it('explains the wrong branch, the stuck pointer and the match separately', () => {
    const hint = localHelp(state, 'Why did my code fail?');
    expect(hint).toContain('went left at 4');
    expect(hint).toContain('right subtree');
    expect(localHelp({ ...state, actual: 'stay' }, 'Explain this step')).toContain('same keys');
    expect(localHelp({ ...state, node: 7 }, 'Explain this step')).toContain('already matches');
  });

  it('handles node zero, missing links and the null pointer without inventing a key', () => {
    expect(localHelp({ ...state, node: 0, actual: null }, 'Show me')).toContain('12 → 4');
    expect(localHelp({ ...state, node: 0, actual: null }, 'Explain this step')).toContain(
      'larger than 0',
    );
    expect(localHelp({ ...state, actual: 'null' }, 'Explain this step')).toContain(
      'skipped the child at 9',
    );
    expect(localHelp({ ...state, right: null, actual: 'right' }, 'Explain this step')).toContain(
      'right link is empty',
    );
    expect(localHelp({ ...state, node: null }, 'Explain this step')).toContain('no node');
  });

  it('explains C++ expressions and complexity with targeted feedback', () => {
    expect(localHelp(state, 'How does ?: work?')).toContain('true condition selects a');
    expect(localHelp(state, 'What is nullptr?')).toContain('before reading');
    expect(localHelp(state, 'Why does height matter?')).toContain('O(log n)');
    expect(localHelp({ ...state, expression: 'p.left' }, 'Why did my code fail?')).toContain(
      'Use ->',
    );
    expect(localHelp({ ...state, actual: null, problem: '' }, 'Why did my code fail?')).toContain(
      'no failing move',
    );
  });

  it('keeps code out of instructions, limits history and identifies live replies', async () => {
    vi.mocked(askTutor).mockResolvedValue({ mode: 'live', reply: '  Try again  ', citations: [] });
    const history = Array.from({ length: 9 }, (_, i) => ({
      role: 'user' as const,
      content: 'Question ' + i,
    }));
    expect(await getHelp(state, 'Why left?', history)).toEqual({
      mode: 'live',
      reply: 'Try again',
    });
    const [request] = vi.mocked(askTutor).mock.calls[0];
    expect(request.history).toEqual(history.slice(-6));
    expect(JSON.parse(request.learnerActivity!)).toEqual(state);
    expect(request.lessonText).not.toContain(state.expression);
  });

  it('replaces errors, empty replies and generic offline replies with contextual hints', async () => {
    vi.mocked(askTutor)
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce({ mode: 'live', reply: ' ', citations: [] })
      .mockResolvedValueOnce({ mode: 'offline', reply: 'generic', citations: [] });
    for (let i = 0; i < 3; i++) {
      expect(await getHelp(state, 'Explain this step', [])).toEqual({
        mode: 'offline',
        reply: localHelp(state, 'Explain this step'),
      });
    }
  });
});
