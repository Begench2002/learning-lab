import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi } from 'vitest';
import { BstLesson } from './Lesson';

vi.mock('../../lib/api', () => ({ fetchHealth: async () => ({ liveAi: false }) }));
it('connects manual search, the first divergence, a repair, and an absent key', async () => {
  window.scrollTo = vi.fn();
  render(
    <MemoryRouter>
      <BstLesson />
    </MemoryRouter>,
  );
  const node = (n: number) =>
    fireEvent.click(screen.getByRole('button', { name: new RegExp('Node ' + n + ',') }));
  const click = (t: string) => fireEvent.click(screen.getByText(t));
  node(10);
  expect(screen.getByText(/That side holds/, { selector: 'p' })).toBeInTheDocument();
  node(3);
  node(6);
  node(7);
  click('Write the C++ →');
  click('▷ Run tests');
  expect(screen.getByText(/Wrong turn. At 3/)).toBeInTheDocument();
  click('Why did my code fail?');
  expect(await screen.findByText(/went left at 3/)).toBeInTheDocument();
  expect(screen.getByText('7 < 3 → false')).toBeInTheDocument();
  expect(
    screen.getByText('key < p->key ? p->left : p->left', { selector: 'code' }),
  ).toBeInTheDocument();
  click('Edit line 3');
  expect(screen.getByLabelText('C++ pointer expression')).toHaveFocus();
  fireEvent.change(screen.getByLabelText('C++ pointer expression'), {
    target: { value: 'key < p->key ? p->left : p->right' },
  });
  expect(screen.queryByText(/Wrong turn. At 3/)).toBeNull();
  click('▷ Run tests');
  expect(screen.getByText('6 of 6 passed')).toBeInTheDocument();
  click('Apply it →');
  node(10);
  node(14);
  click('Follow left and return nullptr');
  expect(screen.getByText('3 of 3 practiced')).toBeInTheDocument();
});
