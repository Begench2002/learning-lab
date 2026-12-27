import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Practice } from './Practice';

function start() {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <Practice />
    </MemoryRouter>,
  );
  const button = (name: string | RegExp) => screen.getByRole('button', { name });
  return { button, user, click: (name: string | RegExp) => user.click(button(name)) };
}

describe('guided and independent practice', () => {
  it('keeps a guided mistake visible, rejects stale repairs and hides help on a new input', async () => {
    const { click, user, button } = start();
    await click('Get a hint');
    await click(/entire right subtree/);
    await click(/Start the trace/);
    await click('Choose node 10');
    await click(/Next move/);
    await click('Choose node 14');
    await click(/Next move/);
    await click('Right · null');
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toHaveTextContent(
      'You chose “Right · null”',
    );
    await click('Left · null');
    await click(/Try the C\+\+ repair/);
    await click('Test my choices');
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toHaveTextContent(
      'correct edge is right',
    );
    const select = screen.getByRole('combobox', { name: 'If larger' });
    await user.selectOptions(select, '1');
    await click('Test my choices');
    expect(button(/Start a solo check/)).toBeEnabled();
    await user.selectOptions(select, '0');
    expect(screen.queryByRole('button', { name: /Start a solo check/ })).toBeNull();
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toHaveTextContent(
      'Run the checks again',
    );
    await user.selectOptions(select, '1');
    await click('Test my choices');
    await click(/Start a solo check/);
    expect(screen.queryByRole('button', { name: 'Get a hint' })).toBeNull();
    expect(screen.getByText('Feedback after submit')).toBeVisible();
    expect(button('Check sequence')).toBeDisabled();
    await click('Left');
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toBeEmptyDOMElement();
    await click('Undo');
    expect(button('Check sequence')).toBeDisabled();
    await click('Found');
    await click('Check sequence');
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toHaveTextContent('Step 1');
    expect(screen.getByText(/0 of 1 solo/)).toBeVisible();
    await click('New solo case');
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toBeEmptyDOMElement();
  });

  it('preserves the probe position across topics and keeps the practice traces independent', async () => {
    const { click } = start();
    await click('Hash tables');
    await click(/Slot 5/);
    await click(/Start the trace/);
    await click('Keep probing');
    await click(/Next move/);
    await click('Shortest paths');
    await click(/S → A → T/);
    await click(/Start the trace/);
    await click('Choose stop S');
    await click(/Next move/);
    await click('Choose stop B');
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toHaveTextContent(
      'A becomes 3',
    );
    await click('Hash tables');
    expect(screen.getByRole('heading', { name: /slot 6/ })).toBeVisible();
    await click('Absent');
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toHaveTextContent('deleted');
    await click('Keep probing');
    await click(/Next move/);
    expect(screen.getByRole('heading', { name: /slot 0/ })).toBeVisible();
  });

  it('walks through AVL rotations, Huffman coding, Union-Find, and Binary heap sessions', async () => {
    const { click, user } = start();

    // 1. AVL rotations: Quiz -> Trace -> Rebalance -> C++ repair
    await click('AVL rotations');
    await click(/Node 40/);
    await click(/Start the trace/);
    await click('Choose node 30');
    await click(/Next move/);
    await click('Choose node 20');
    await click(/Next move/);
    await click('Right rotate');
    expect(screen.getByText(/Balanced \(LL fixed\)/)).toBeVisible();
    await click(/Try the C\+\+ repair/);
    await user.selectOptions(screen.getByRole('combobox', { name: /bent LR/ }), '1');
    await user.selectOptions(screen.getByRole('combobox', { name: /straight LL/ }), '1');
    await click('Test my choices');
    expect(screen.getByRole('button', { name: /Start a solo check/ })).toBeEnabled();

    // 2. Huffman coding: Quiz -> First merge
    await click('Huffman coding');
    await click(/Symbol A/);
    await click(/Start the trace/);
    await click(/C:3 \+ D:2|D:2 \+ C:3/);
    expect(screen.getByRole('status', { name: 'Practice feedback' })).toHaveTextContent(/weight 5/);

    // 3. Union-Find: Quiz -> Union -> Path compression
    await click('Union-Find');
    await click(/Size 3/);
    await click(/Start the trace/);
    await click(/^0$/);
    await click(/Next move/);
    await click(/^3$/);
    await click(/Next move/);
    await click(/^0$/);
    expect(screen.getByText(/points directly to root 0/)).toBeVisible();

    // 4. Binary heap: Quiz -> Sift down via tree click -> C++ repair
    await click('Binary heap');
    await click(/Indices 3 and 4/);
    await click(/Start the trace/);
    await click(/Swap with right child 8/);
    await click(/Next move/);
    await click(/Swap with left child 11/);
    await click(/Try the C\+\+ repair/);
    await user.selectOptions(screen.getByRole('combobox', { name: /Pick smaller child/ }), '1');
    await user.selectOptions(screen.getByRole('combobox', { name: /Swap with parent/ }), '1');
    await click('Test my choices');
    expect(screen.getByRole('button', { name: /Start a solo check/ })).toBeEnabled();
  });
});
