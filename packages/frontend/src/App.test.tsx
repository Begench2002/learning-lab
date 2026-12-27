import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import {
  resetDatabaseForTests,
  seedSampleWorkspaces,
  setLessonCompleted,
  saveWorkspace,
} from './storage/db';
import { renderInteractive } from './interactive/registry';
import { computerArchitectureWorkspace } from '@learning-lab/shared';

describe('core frontend behavior', () => {
  beforeEach(async () => {
    window.location.hash = '';
    sessionStorage.clear();
    localStorage.clear?.();
    await resetDatabaseForTests();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo) => {
        const url = String(input);
        if (url.includes('/api/health')) {
          return new Response(
            JSON.stringify({
              ok: true,
              service: 'learning-lab',
              liveAi: false,
              liveSearch: false,
              provenanceHint: 'offline',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response('not found', { status: 404 });
      }),
    );
  });

  it('opens on the home dashboard and seeds sample workspaces', async () => {
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'What would you like to learn?' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Computer Architecture from Scratch')).toBeInTheDocument();
    expect(
      await screen.findByText('Sanskrit: Script, Sound, and First Grammar'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Sample content').length).toBeGreaterThan(0);
  });

  it('links directly to lessons and puts Start one Tab after the goal', async () => {
    const user = userEvent.setup();
    render(<App />);
    const start = await screen.findByRole('button', { name: 'Start learning' });
    expect(start).toBeDisabled();
    expect(await screen.findByRole('link', { name: /Build a number from bits/ })).toHaveAttribute(
      'href',
      '#/workspace/sample-computer-architecture/lesson/ca-l1',
    );
    expect(screen.getByRole('link', { name: /Meet the first two vowels/ })).toHaveAttribute(
      'href',
      '#/workspace/sample-sanskrit/lesson/sa-l1',
    );
    expect(screen.getByRole('link', { name: /Debug a tree search/ })).toHaveAttribute(
      'href',
      '#/cse100/bst',
    );
    expect(screen.getByRole('link', { name: /CSE 100 practice/ })).toHaveAttribute(
      'href',
      '#/cse100/practice',
    );
    expect(screen.queryByText('Next lesson')).toBeNull();
    await user.type(screen.getByLabelText('Learning goal'), 'CSE 100');
    await user.tab();
    expect(start).toHaveFocus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(window.location.hash).toBe('#/cse100'));
  });

  it('opens CSE 100 practice from the library and returns to the existing labs', async ({
    onTestFinished,
  }) => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    onTestFinished(() => {
      scroll.mockRestore();
    });
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('link', { name: /CSE 100 practice/ }));
    expect(await screen.findByRole('heading', { name: 'Advanced Data Structures' })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Foundation labs' }));
    expect(await screen.findByRole('navigation', { name: 'CSE 100 labs' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Practice · Trees/ })).toHaveAttribute(
      'href',
      '#/cse100/practice',
    );
  });

  it('resumes the first unfinished lesson and ignores progress on deleted lessons', async () => {
    await setLessonCompleted('sample-computer-architecture', 'ca-l1', true);
    await setLessonCompleted('sample-sanskrit', 'deleted', true);
    render(<App />);
    expect(
      await screen.findByRole('link', { name: /Next lesson.*Signed integers/ }),
    ).toHaveAttribute('href', '#/workspace/sample-computer-architecture/lesson/ca-l2');
  });

  it('offers review for a finished workspace and handles removed sample lessons', async () => {
    const sample = computerArchitectureWorkspace;
    const chapter = sample.chapters[0];
    await saveWorkspace({ ...sample, chapters: [{ ...chapter, lessons: [chapter.lessons[1]] }] });
    await setLessonCompleted(sample.id, 'ca-l2', true);
    render(<App />);
    expect(await screen.findByRole('link', { name: /Review lessons/ })).toHaveAttribute(
      'href',
      '#/workspace/sample-computer-architecture',
    );
    expect(screen.queryByText('Next lesson')).toBeNull();
    expect(screen.queryByText('Build a number from bits')).toBeNull();
  });

  it('finishes saving a theme change interrupted by a reload', async () => {
    sessionStorage.setItem('learning-lab:pending-theme', 'dark');
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Light mode' })).toBeVisible();
    await waitFor(() => expect(sessionStorage.getItem('learning-lab:pending-theme')).toBeNull());
  });

  it('toggles dark mode', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'What would you like to learn?' });
    await user.click(screen.getByRole('button', { name: /dark mode/i }));
    await waitFor(() => expect(document.documentElement.classList.contains('dark')).toBe(true));
  });

  it('rejects invalid interactive JSON instead of executing it', async () => {
    await seedSampleWorkspaces();
    render(
      <>
        {renderInteractive(
          { type: 'custom-js', id: 'x', code: 'alert(1)' },
          { workspaceId: 'sample-computer-architecture', lessonId: 'ca-l1' },
        )}
      </>,
    );
    expect(screen.getByText(/Interactive component rejected/i)).toBeInTheDocument();
  });

  it('sends unknown hash routes back to the home dashboard', async () => {
    window.location.hash = '#/404.html';
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'What would you like to learn?' }),
    ).toBeInTheDocument();
  });

  it('loads sample workspaces when the backend is unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );
    render(<App />);
    expect(await screen.findByText('Computer Architecture from Scratch')).toBeInTheDocument();
    expect(
      await screen.findByText('Sanskrit: Script, Sound, and First Grammar'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/local samples still work|Sample and offline mode/i),
    ).toBeInTheDocument();
  });

  it('renders a validated binary converter from sample JSON', async () => {
    render(
      <>
        {renderInteractive(computerArchitectureWorkspace.interactives['ca-binary-intro'], {
          workspaceId: computerArchitectureWorkspace.id,
          lessonId: 'ca-l1',
        })}
      </>,
    );
    await waitFor(() => {
      expect(screen.getByText('8-bit laboratory')).toBeInTheDocument();
    });
    expect(screen.getByText('Unsigned')).toBeInTheDocument();
  });
});
