import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { computerArchitectureWorkspace as sample, createDemoWorkspace } from '@learning-lab/shared';
import { App } from './App';
import * as db from './storage/db';
import { courseMatch } from './lib/courseMatch';
import { resetBackendStateForTests } from './lib/api';
import { sectionFor, sectionKey, sections } from './cse100/course';

beforeEach(async () => {
  await db.resetDatabaseForTests();
  resetBackendStateForTests();
  sessionStorage.clear();
  vi.stubGlobal('localStorage', sessionStorage);
  window.location.hash = '#/';
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/api/health')) return Response.json({ liveAi: true, liveSearch: false });
      if (url.endsWith('/api/tutor'))
        return Response.json({
          reply: 'Start with the place values.',
          mode: 'live',
          citations: [],
        });
      if (url.endsWith('/api/learn'))
        return Response.json(createDemoWorkspace(JSON.parse(String(init?.body))));
      throw new Error('Unexpected request');
    }),
  );
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const requests = (endpoint: string) =>
  vi.mocked(fetch).mock.calls.filter(([url]) => String(url).endsWith(endpoint));
const button = (name: string) => screen.getByRole('button', { name });

// jsdom does not implement the complete File API.
function upload(name: string, content: string, type = 'text/plain') {
  const file = new File([content], name, { type });
  Object.assign(file, {
    text: async () => content,
    arrayBuffer: async () => new TextEncoder().encode(content).buffer,
  });
  return file;
}
function read(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

it('keeps personal course requests separate from the published UCSD listings', () => {
  expect(courseMatch('CSE 100', { university: 'Other College' })).toBeUndefined();
  expect(courseMatch('CSE 100', { professor: 'Dr. Unlisted' })).toBeUndefined();
  expect(courseMatch('CSE 100', { studyTime: '3 days' })).toBeUndefined();
  expect(courseMatch('CSE 100', { courseName: 'CSE 100R' })).toBeUndefined();
  expect(
    courseMatch('Computer Architecture', { learningObjectives: 'Build a core' }),
  ).toBeUndefined();
  expect(courseMatch('Advanced Data Structures')).toBeUndefined();
  const archived = sections.find((s) => s.number === '100R' && s.term === 'Winter 2024')!;
  expect(
    courseMatch('Advanced Data Structures', {
      courseName: 'CSE100R',
      professor: 'Dr. Moshiri',
      academicTerm: archived.term,
    }),
  ).toBe('/cse100?section=' + archived.id);
  localStorage.setItem(sectionKey, archived.id);
  expect(sectionFor()).toBe(archived);
  expect(courseMatch('UCSD CSE 100R')).toBe('/cse100');
  expect(courseMatch('CSE 100')).toBe('/cse100?section=' + sections[0].id);
});

it('keeps edited excerpts on going back, gives a local-only choice and preserves the original', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button('Add materials'));
  const file = upload('private-name.md', '# Cell division\nPersonal text');
  await user.upload(screen.getByLabelText('Choose files'), file);
  await user.click(button('Done'));
  await user.click(button('Start learning'));
  const topic = await screen.findByLabelText('Topic for your plan');
  expect(topic).toHaveValue('Cell division');
  await user.clear(topic);
  await user.type(topic, 'Mitosis');
  const excerpt = screen.getByLabelText('Text to include');
  await user.clear(excerpt);
  await user.type(excerpt, 'Cells');
  await user.click(button('Go back'));
  await user.click(button('Start learning'));
  expect(await screen.findByLabelText('Text to include')).toHaveValue('Cells');
  expect(screen.getByLabelText('Topic for your plan')).toHaveValue('Mitosis');
  await user.click(button('Create local outline'));
  await screen.findByRole('heading', { name: 'Mitosis' });
  expect(requests('/api/learn')).toHaveLength(0);
  const workspace = (await db.listWorkspaces()).find((w) => w.title === 'Mitosis')!;
  expect(workspace.uploads[0].textExcerpt).toBe('Cells');
  expect(await read((await db.getOriginal(workspace.id, workspace.uploads[0]))!)).toBe(
    '# Cell division\nPersonal text',
  );
});

it('keeps an unreadable file out of the query and edits its topic before sending metadata', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button('Add materials'));
  await user.upload(
    screen.getByLabelText('Choose files'),
    upload('private-name.pdf', 'private scan', 'application/pdf'),
  );
  await user.click(button('Done'));
  await user.click(button('Start learning'));
  const topic = await screen.findByLabelText('Topic for your plan');
  expect(topic).toHaveValue('');
  expect(button('Send and start')).toBeDisabled();
  await user.type(topic, 'International trade');
  await user.click(button('Send and start'));
  await screen.findByRole('heading', { name: 'International trade' });
  expect(requests('/api/learn')).toHaveLength(1);
  const request = JSON.parse(String(requests('/api/learn')[0][1]?.body));
  expect(request.topic).toBe('International trade');
  expect(request.documents).toEqual([{ name: 'private-name.pdf', mimeType: 'application/pdf' }]);
});

it('lets a learner retry a local save without replaying the generation request', async () => {
  const user = userEvent.setup();
  const save = vi.spyOn(db, 'saveCreatedWorkspace').mockRejectedValueOnce(new Error('storage'));
  render(<App />);
  await user.type(screen.getByLabelText('Learning goal'), 'Linear algebra{Enter}');
  await screen.findByRole('alert');
  expect(button('Start learning')).toBeDisabled();
  await user.click(button('Retry save'));
  await screen.findByRole('heading', { name: 'Linear algebra' });
  expect(save).toHaveBeenCalledTimes(2);
  expect(requests('/api/learn')).toHaveLength(1);
});

it('isolates files of the same name and size and rejects a bad read atomically', async () => {
  const files = [upload('notes.txt', 'abcd'), upload('notes.txt', 'efgh')];
  const ws = createDemoWorkspace({
    topic: 'Letters',
    documents: files.map((f) => ({ name: f.name, mimeType: f.type })),
  });
  await db.saveCreatedWorkspace(ws, files);
  for (const [i, item] of ws.uploads.entries()) {
    expect(await read((await db.getOriginal(ws.id, item))!)).toBe(await files[i].text());
    expect(await db.getOriginal('other', item)).toBeUndefined();
  }
  files[1].arrayBuffer = async () => {
    throw new Error('read failed');
  };
  await expect(db.saveCreatedWorkspace({ ...ws, id: 'broken' }, files)).rejects.toThrow(
    'read failed',
  );
  expect(await db.getWorkspace('broken')).toBeUndefined();
  expect(await db.getOriginal('broken', ws.uploads[0])).toBeUndefined();
});

it('does not overwrite tutor history after a failed read or repeat a request after a failed save', async () => {
  const user = userEvent.setup();
  const lessonId = 'ca-l1';
  await db.saveTutorThread({
    id: sample.id + ':' + lessonId,
    workspaceId: sample.id,
    lessonId,
    updatedAt: new Date().toISOString(),
    messages: [
      {
        id: 'previous',
        createdAt: new Date().toISOString(),
        content: 'An earlier question',
        role: 'user',
        mode: 'offline',
      },
    ],
  });
  vi.spyOn(db, 'getTutorThread').mockRejectedValueOnce(new Error('storage'));
  vi.spyOn(db, 'saveTutorThread').mockRejectedValueOnce(new Error('storage'));
  window.location.hash = '#/workspace/' + sample.id + '/lesson/' + lessonId;
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Ask tutor' }));
  const alert = await screen.findByRole('alert');
  expect(button('Hint')).toBeDisabled();
  await user.click(within(alert).getByRole('button', { name: 'Try again' }));
  await screen.findByText('An earlier question');
  await user.type(screen.getByLabelText('Ask about this lesson'), 'How do I start?{Enter}');
  await screen.findByText('Start with the place values.');
  await user.click(await screen.findByRole('button', { name: 'Retry save' }));
  await waitFor(async () =>
    expect((await db.getTutorThread(sample.id, lessonId))?.messages.map((m) => m.content)).toEqual([
      'An earlier question',
      'How do I start?',
      'Start with the place values.',
    ]),
  );
  expect(requests('/api/tutor')).toHaveLength(1);
});

it('keeps malformed service responses out of the student library', async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      Response.json(
        url.endsWith('/api/health')
          ? { liveAi: true, liveSearch: true }
          : { id: sample.id, title: 'Incomplete' },
      ),
    ),
  );
  render(<App />);
  await user.type(screen.getByLabelText('Learning goal'), 'Fluid mechanics{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent('Your existing courses are unchanged');
  expect((await db.getWorkspace(sample.id))?.title).toBe(sample.title);
  expect(requests('/api/learn')).toHaveLength(1);
});

it('offers a readable retry when opening or saving a note fails', async () => {
  const user = userEvent.setup();
  const read = vi.spyOn(db, 'getNote').mockRejectedValueOnce(new Error('storage'));
  const write = vi.spyOn(db, 'saveNote').mockRejectedValueOnce(new Error('storage'));
  window.location.hash = '#/notebook';
  render(<App />);
  await user.click(await screen.findByRole('button', { name: /What changes when I flip/ }));
  await screen.findByRole('alert');
  expect(screen.queryByLabelText('Edit note')).toBeNull();
  expect(write).not.toHaveBeenCalled();
  await user.click(button('Try again'));
  const input = await screen.findByLabelText('Edit note');
  await user.type(input, '1');
  await screen.findByRole('alert');
  expect(input).toHaveValue('1');
  await user.click(button('Retry save'));
  await screen.findByText('Saved on this device');
  expect(read).toHaveBeenCalledTimes(2);
  expect((await db.getNote(sample.id, 'ca-l1'))?.body).toBe('1');
  expect(write).toHaveBeenCalledTimes(2);
});
