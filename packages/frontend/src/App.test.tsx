import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { resetDatabaseForTests, seedSampleWorkspaces } from './storage/db';
import { renderInteractive } from './interactive/registry';
import { computerArchitectureWorkspace } from '@learning-lab/shared';

describe('core frontend behavior', () => {
  beforeEach(async () => {
    window.location.hash = '';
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
    expect(await screen.findByText('What do you want to learn?')).toBeInTheDocument();
    expect(await screen.findByText('Computer Architecture from Scratch')).toBeInTheDocument();
    expect(await screen.findByText('Sanskrit: Script, Sound, and First Grammar')).toBeInTheDocument();
    expect(screen.getAllByText('Sample content').length).toBeGreaterThan(0);
  });

  it('toggles dark mode', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'What do you want to learn?' });
    await user.click(screen.getByRole('button', { name: /dark mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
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
    expect(await screen.findByText('What do you want to learn?')).toBeInTheDocument();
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
    expect(await screen.findByText('Sanskrit: Script, Sound, and First Grammar')).toBeInTheDocument();
    expect(await screen.findByText(/local samples still work|Sample and offline mode/i)).toBeInTheDocument();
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
