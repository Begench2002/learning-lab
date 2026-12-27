import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { computerArchitectureWorkspace as sample } from '@learning-lab/shared';
import { App } from './App';
import { getNote, resetDatabaseForTests, saveNote, saveWorkspace } from './storage/db';
import { resetBackendStateForTests } from './lib/api';

beforeEach(async () => {
  await resetDatabaseForTests();
  resetBackendStateForTests();
  // Use a fresh browser store even where Node exposes an empty storage shim.
  sessionStorage.clear();
  vi.stubGlobal('localStorage', sessionStorage);
  window.location.hash = '#/';
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('offline', { status: 404 })),
  );
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('keeps the course code, professor, term, and original labs together', async () => {
  const user = userEvent.setup();
  render(<App />);
  const course = await screen.findByRole('link', { name: /Advanced Data Structures/ });
  expect(course).toHaveAttribute('href', '#/cse100');
  await user.click(course);
  expect(await screen.findByRole('heading', { name: 'Advanced Data Structures' })).toBeVisible();
  expect(screen.getByText(/Niema Moshiri/)).toBeVisible();
  expect(screen.getByText(/Winter 2027/)).toBeVisible();
  expect(screen.getByRole('link', { name: /Start first lab/ })).toHaveAttribute(
    'href',
    '#/cse100/search',
  );
  await user.click(screen.getByRole('link', { name: /Hash tables.*Probe/ }));
  expect(await screen.findByRole('button', { name: 'Hash tables', pressed: true })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Shortest paths' }));
  expect(location.hash).toMatch(/practice\?topic=graph/);
});

it('opens a named section from a topic without creating a demo or calling /learn', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText('Learning goal'), 'UCSD CSE 100R{Enter}');
  await screen.findByRole('heading', { name: 'Advanced Data Structures' });
  expect(screen.getByText(/CSE 100R/)).toBeVisible();
  expect(vi.mocked(fetch).mock.calls.every(([url]) => String(url).endsWith('/api/health'))).toBe(
    true,
  );
});

it('searches by university and professor across courses from the keyboard', async () => {
  const user = userEvent.setup();
  await saveWorkspace({
    ...sample,
    id: 'personal',
    title: 'My own course',
    personalization: {
      professor: 'Dr. Chen',
      university: 'City College',
      academicTerm: 'Fall 2026',
    },
  });
  render(<App />);
  await user.keyboard('{Control>}k{/Control}');
  const dialog = await screen.findByRole('dialog', { name: 'Search library' });
  await user.type(within(dialog).getByRole('searchbox'), 'city chen');
  await user.click(await within(dialog).findByRole('link', { name: /My own course/ }));
  expect(await screen.findByRole('heading', { name: 'My own course' })).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText(/City College/)).toBeVisible();
  expect(screen.getByText(/Dr. Chen/)).toBeVisible();
});

it('opens a real activity from the cross-course practice page', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('link', { name: 'Practice' }));
  await user.click(await screen.findByRole('link', { name: /8-bit laboratory/ }));
  expect(await screen.findByLabelText('Toggle bit with weight 4')).toBeVisible();
  expect(location.hash).toContain('ca-l1?activity=ca-binary-intro');
});

it('edits a saved note without leaking into another course', async () => {
  const user = userEvent.setup();
  await saveNote(sample.id, 'Weight of 4', 'ca-l1');
  await saveNote('cse100', 'Check a null child', 'bst');
  render(<App />);
  await user.click(screen.getByRole('link', { name: 'Notebook' }));
  await user.click(await screen.findByRole('button', { name: /Weight of 4/ }));
  const note = await screen.findByLabelText('Edit note');
  await user.type(note, ' and 2');
  await waitFor(async () =>
    expect((await getNote(sample.id, 'ca-l1'))?.body).toBe('Weight of 4 and 2'),
  );
  expect((await getNote('cse100', 'bst'))?.body).toBe('Check a null child');
  expect(screen.getByRole('link', { name: /Open lesson/ })).toHaveAttribute(
    'href',
    '#/workspace/sample-computer-architecture/lesson/ca-l1',
  );
});

it('lets a student recall a saved note privately and compare it without changing it', async () => {
  const user = userEvent.setup();
  await saveNote('cse100', 'Discard one subtree.', 'bst');
  window.location.hash = '#/notebook';
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Review notes' }));
  const session = within(screen.getByRole('dialog', { name: 'Recall practice' }));
  expect(session.queryByText('Discard one subtree.')).toBeNull();
  await user.type(session.getByLabelText('Your recall'), 'Go left for a smaller key.');
  await user.click(session.getByRole('button', { name: 'Show my note' }));
  expect(session.getByText('Discard one subtree.')).toBeVisible();
  expect(session.getByText('Go left for a smaller key.')).toBeVisible();
  await user.click(session.getByRole('button', { name: 'Finish review' }));
  expect((await getNote('cse100', 'bst'))?.body).toBe('Discard one subtree.');
  expect(vi.mocked(fetch).mock.calls.every(([url]) => String(url).endsWith('/api/health'))).toBe(
    true,
  );
});

it('can reopen an unfinished lesson before any completion credit exists', async () => {
  const user = userEvent.setup();
  window.location.hash = '#/workspace/sample-computer-architecture/lesson/ca-l2';
  render(<App />);
  await screen.findByRole('heading', { name: /Signed integers/ });
  await user.click(screen.getByRole('link', { name: 'Library' }));
  expect(await screen.findByRole('link', { name: /Last lesson.*Signed integers/ })).toHaveAttribute(
    'href',
    '#/workspace/sample-computer-architecture/lesson/ca-l2',
  );
  expect(screen.queryByText(/Course complete/)).toBeNull();
});

it('uses the right archived syllabus and never substitutes a different professor’s section', async () => {
  const user = userEvent.setup();
  window.location.hash = '#/cse100';
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Change section' }));
  await user.click(screen.getByRole('button', { name: /Niema Moshiri.*Winter 2024.*100R/ }));
  expect(await screen.findByRole('link', { name: 'Archived syllabus' })).toHaveAttribute(
    'href',
    'https://cseweb.ucsd.edu/classes/wi24/cse100R-a/',
  );
  await user.click(screen.getByRole('button', { name: 'Change section' }));
  await user.click(screen.getByRole('button', { name: /Debashis Sahoo.*Spring 2024/ }));
  expect(screen.queryByRole('link', { name: 'Archived syllabus' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Moshiri’s teaching example' })).toBeNull();
  expect(await screen.findByRole('link', { name: /Session index/ })).toHaveAttribute(
    'href',
    'https://podcast.ucsd.edu/watch/sp24/cse100_a00',
  );
});

it('links the selected archive to the correct reading inside a lab and keeps that activity mounted', async () => {
  const user = userEvent.setup();
  window.location.hash = '#/cse100?section=WI26-100-A00';
  render(<App />);
  await user.click(await screen.findByRole('link', { name: 'Start first lab' }));
  await user.click(await screen.findByRole('button', { name: 'Card 4, hidden' }));
  await user.click(screen.getByRole('button', { name: 'Reading' }));
  const modal = within(screen.getByRole('dialog', { name: 'Reading for this activity' }));
  expect(modal.getByRole('link', { name: /Complexity classes/ })).toHaveAttribute(
    'href',
    'https://cogniterra.org/lesson/36400/step/1?unit=28140',
  );
  expect(modal.getByRole('link', { name: /Discussion index/ })).toHaveAttribute(
    'href',
    'https://podcast.ucsd.edu/watch/wi26/cse100_a01',
  );
  expect(modal.queryByRole('link', { name: /Archived syllabus/ })).toBeNull();
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: /Keep right/ })).toBeVisible();
});

it('does not apply historical course percentages to the Winter 2027 listing', async () => {
  const user = userEvent.setup();
  window.location.hash = '#/cse100';
  render(<App />);
  await user.click(await screen.findByText('Homework and exam prep'));
  expect(screen.queryByText(/14% to reading/)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Change section' }));
  await user.click(screen.getByRole('button', { name: /Winter 2024.*100R/ }));
  expect(await screen.findByText(/14% to reading/)).toBeVisible();
});

it('filters practice by course and activity type together', async () => {
  const user = userEvent.setup();
  window.location.hash = '#/practice';
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Flashcards' }));
  await user.selectOptions(screen.getByLabelText('Filter practice by course'), 'sample-sanskrit');
  await waitFor(() => expect(location.hash).toContain('format=cards&course=sample-sanskrit'));
  expect(screen.getByRole('link', { name: /Independent vowels/ })).toBeVisible();
  expect(screen.queryByRole('link', { name: /Script check/ })).toBeNull();
  expect(screen.queryByRole('link', { name: /8-bit laboratory/ })).toBeNull();
});

it('opens the right notebook entry from a first-use prompt', async () => {
  const user = userEvent.setup();
  window.location.hash = '#/notebook';
  render(<App />);
  await user.click(await screen.findByRole('button', { name: /What changes when I flip/ }));
  await user.type(await screen.findByLabelText('Edit note'), 'Each bit has a weight.');
  await screen.findByText('Saved on this device');
  await user.click(screen.getByRole('button', { name: 'Done' }));
  expect((await getNote(sample.id, 'ca-l1'))?.body).toBe('Each bit has a weight.');
  expect(await getNote('cse100', 'search')).toBeUndefined();
});

it('opens the saved tree expression directly without awarding completion', async () => {
  localStorage.setItem(
    'learning-lab:last-lesson',
    JSON.stringify({ workspaceId: 'cse100', lessonId: 'bst' }),
  );
  localStorage.setItem('cse100:bst:1:expression', 'p->left');
  const user = userEvent.setup();
  render(<App />);
  const draft = await screen.findByRole('link', { name: /Saved draft/ });
  expect(draft).toHaveAttribute('href', '#/cse100/bst?stage=code');
  await user.click(draft);
  expect(await screen.findByLabelText('C++ pointer expression')).toHaveValue('p->left');
  expect(screen.getByText('0 of 3 practiced')).toBeVisible();
  expect(screen.queryByText(/of 6 passed/)).toBeNull();
});
