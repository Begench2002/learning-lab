import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import {
  computerArchitectureWorkspace as sample,
  workspaceProgressPercent,
} from '@learning-lab/shared';
import { App } from './App';
import {
  resetDatabaseForTests,
  saveNote,
  getNote,
  setLessonCompleted,
  savePreferences,
  getPreferences,
} from './storage/db';
import { binaryFeedback } from './interactive/practice';
import { fetchHealth, createLearningWorkspace, resetBackendStateForTests } from './lib/api';

beforeEach(async () => {
  await resetDatabaseForTests();
  resetBackendStateForTests();
  window.location.hash = '#/workspace/' + sample.id;
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('offline', { status: 404 })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('starts with the next incomplete lesson and keeps controls in edit mode', async () => {
  const user = userEvent.setup();
  await setLessonCompleted(sample.id, 'ca-l1', true);
  render(<App />);
  expect(await screen.findByRole('link', { name: /Continue learning/ })).toHaveAttribute(
    'href',
    expect.stringContaining('/lesson/ca-l2'),
  );
  expect(screen.queryByText('Remove chapter')).toBeNull();
  await user.click(screen.getByText('Edit roadmap'));
  expect(screen.getAllByText('Remove chapter')).toHaveLength(sample.chapters.length);
});

it('ignores deleted lessons in overall progress', () => {
  expect(
    workspaceProgressPercent(sample, [
      { workspaceId: sample.id, lessonId: 'removed', completed: true, updatedAt: '' },
    ]),
  ).toBe(0);
});

it('checks practice locally, hides test totals and keeps notes separate on navigation', async () => {
  const user = userEvent.setup();
  await saveNote(sample.id, 'second', 'ca-l2');
  render(<App />);
  await user.click(await screen.findByRole('link', { name: /Start learning/ }));
  await user.click(await screen.findByRole('button', { name: 'Practice' }));
  await user.click(screen.getByLabelText('Toggle bit with weight 4'));
  await user.click(screen.getByText('Ask tutor'));
  await user.click(screen.getByText('Check answer'));
  expect(screen.getByRole('status')).toHaveTextContent('1 too low');
  await user.click(screen.getByLabelText('Toggle bit with weight 1'));
  await user.click(screen.getByText('Check bits'));
  expect(screen.getByRole('status')).toHaveTextContent('Correct');
  await user.click(screen.getByText('Test'));
  expect(screen.queryByText('Unsigned')).toBeNull();
  await user.click(screen.getByText('Outline & notes'));
  await user.type(screen.getByLabelText('Lesson notes'), 'first');
  await user.click(screen.getByText(/Next lesson/));
  await user.click(await screen.findByText('Outline & notes'));
  expect(await screen.findByDisplayValue('second')).toBeVisible();
  expect(await getNote(sample.id, 'ca-l1')).toMatchObject({ body: 'first' });
  expect(screen.queryByText(/1 too low/)).toBeNull();
  await user.click(screen.getByText(/Previous/));
  await user.click(await screen.findByText('Outline & notes'));
  expect(await screen.findByDisplayValue('first')).toBeVisible();
  await waitFor(async () =>
    expect(await getNote(sample.id, 'ca-l2')).toMatchObject({ body: 'second' }),
  );
});

it('identifies a missing or extra switch', () => {
  expect(binaryFeedback(41, 45, true)).toMatch(/4 switch.*on/);
  expect(binaryFeedback(53, 45, true)).toMatch(/16 switch.*off/);
});

it('rechecks a missing backend after cooldown without resubmitting failed requests', async () => {
  vi.useFakeTimers();
  await fetchHealth();
  vi.advanceTimersByTime(16000);
  await createLearningWorkspace({ topic: 'Sanskrit' });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenLastCalledWith('/api/health', expect.anything());
});

it('checks the selected multiple-choice response through the tutor', async () => {
  const user = userEvent.setup();
  window.location.hash += '/lesson/ca-l2';
  render(<App />);
  const article = await screen.findByRole('article');
  const choice = article.querySelector('button[aria-pressed="false"].text-left');
  expect(choice).toBeTruthy();
  await user.click(choice!);
  expect(choice).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByText('Ask tutor'));
  await user.click(screen.getAllByText('Check answer').at(-1)!);
  expect(await screen.findByText(/^(Correct|Not quite)\./)).toBeVisible();
});

it('keeps one card face accessible and returns to the front when going back', async () => {
  window.location.hash = '#/workspace/sample-sanskrit/lesson/sa-l1';
  const user = userEvent.setup();
  render(<App />);
  const card = await screen.findByRole('button', { name: /अ a/ });
  expect(card).not.toHaveAccessibleName(/short a/);
  card.focus();
  await user.keyboard('{Enter}');
  expect(card).toHaveAccessibleName(/short a/);
  await user.click(screen.getByRole('button', { name: 'Still learning' }));
  await screen.findByText(/Card 2 of/);
  await user.click(screen.getByRole('button', { name: 'Flip' }));
  await user.click(screen.getByRole('button', { name: 'Previous' }));
  expect(screen.getByRole('button', { name: /अ a/ })).not.toHaveAccessibleName(/short a/);
});

it('returns keyboard focus to the tutor control after Escape', async () => {
  const user = userEvent.setup();
  window.location.hash += '/lesson/ca-l1';
  render(<App />);
  const trigger = await screen.findByRole('button', { name: 'Ask tutor' });
  await user.click(trigger);
  expect(screen.getByRole('button', { name: 'Close tutor' })).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('saves panel and theme changes together', async () => {
  await Promise.all([
    savePreferences({ theme: 'dark' }),
    savePreferences({ leftPanelOpen: false }),
  ]);
  expect(await getPreferences()).toEqual({
    theme: 'dark',
    leftPanelOpen: false,
    rightPanelOpen: false,
  });
});

it('leaves a selection available to copy until the learner requests a removable preview', async () => {
  window.location.hash += '/lesson/ca-l1';
  const user = userEvent.setup();
  render(<App />);
  const heading = await screen.findByRole('heading', { name: 'Why computers speak in bits' });
  const range = document.createRange();
  range.selectNodeContents(heading);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  fireEvent(document, new Event('selectionchange'));
  expect(selection.toString()).toBe(heading.textContent);
  expect(screen.queryByLabelText('Ask about this lesson')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Explain selection' }));
  expect(screen.getByRole('blockquote')).toHaveTextContent(heading.textContent!);
  expect(screen.getByRole('log')).toBeEmptyDOMElement();
  await user.click(screen.getByRole('button', { name: 'Remove excerpt' }));
  expect(screen.queryByRole('blockquote')).toBeNull();
  expect(screen.getByRole('log')).toBeEmptyDOMElement();
});
