import {
  createDemoWorkspace,
  workspaceSchema,
  offlineTutorReply,
  type HealthResponse,
  type LearnRequest,
  type TutorRequest,
  type TutorResponse,
  type Workspace,
} from '@learning-lab/shared';

const API_BASE = import.meta.env.VITE_API_BASE ?? '';
const deadlines = { '/api/health': 5000, '/api/tutor': 30000, '/api/learn': 90000 };
let retryAfter = 0;
function markUnavailable() {
  backendState = 'down';
  retryAfter = Date.now() + 15000;
}

let backendState: 'unknown' | 'up' | 'down' = 'unknown';

const OFFLINE_HEALTH: HealthResponse = {
  ok: true,
  service: 'learning-lab',
  liveAi: false,
  liveSearch: false,
  provenanceHint: 'offline',
};

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

async function apiFetch(path: keyof typeof deadlines, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), deadlines[path]);
  try {
    return await fetch(apiUrl(path), { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

class RequestError extends Error {}

function isClientError(status: number): boolean {
  return status >= 400 && status < 500 && status !== 404 && status !== 405;
}

async function extractErrorMessage(response: Response): Promise<string> {
  const detail = (await response.text()).trim();
  if (detail) {
    try {
      const parsed = JSON.parse(detail) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error.trim();
      }
    } catch {
      /* Fall back to raw text when response is not JSON. */
    }
    return detail;
  }
  return `Request failed (${response.status})`;
}

export async function fetchHealth(): Promise<HealthResponse> {
  try {
    const response = await apiFetch('/api/health');
    if (!response.ok) {
      markUnavailable();
      return OFFLINE_HEALTH;
    }
    const report = await response.json();
    if (typeof report?.liveAi !== 'boolean' || typeof report?.liveSearch !== 'boolean') {
      markUnavailable();
      return OFFLINE_HEALTH;
    }
    backendState = 'up';
    return report;
  } catch {
    markUnavailable();
    return OFFLINE_HEALTH;
  }
}

async function backendAvailable(): Promise<boolean> {
  if (backendState === 'unknown' || (backendState === 'down' && Date.now() >= retryAfter)) {
    await fetchHealth();
  }
  return backendState === 'up';
}

function localDemoWorkspace(request: LearnRequest): Workspace {
  return createDemoWorkspace(
    request,
    [],
    ['Live research was unavailable, so this workspace was created locally as a demo.'],
  );
}

export async function createLearningWorkspace(request: LearnRequest): Promise<Workspace> {
  if (!(await backendAvailable())) {
    return localDemoWorkspace(request);
  }

  try {
    const response = await apiFetch('/api/learn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (response.ok) {
      const workspace = workspaceSchema.safeParse(await response.json());
      if (workspace.success) return workspace.data;
      throw new RequestError(
        'This course could not be opened. Your existing courses are unchanged.',
      );
    }
    if (isClientError(response.status)) {
      throw new RequestError(await extractErrorMessage(response));
    }
  } catch (error) {
    if (error instanceof RequestError) {
      throw error;
    }
  }

  markUnavailable();
  return localDemoWorkspace(request);
}

export async function askTutor(request: TutorRequest): Promise<TutorResponse> {
  if (!(await backendAvailable())) {
    return offlineTutorReply(request);
  }

  try {
    const response = await apiFetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (response.ok) {
      const data = await response.json();
      if (
        (data?.mode !== 'live' && data?.mode !== 'offline') ||
        typeof data.reply !== 'string' ||
        !Array.isArray(data.citations) ||
        !data.citations.every(
          (ref: unknown) =>
            ref && typeof ref === 'object' && 'sourceId' in ref && typeof ref.sourceId === 'string',
        )
      ) {
        throw new RequestError('The tutor returned an unreadable answer. Please try again.');
      }
      return data;
    }
    if (isClientError(response.status)) {
      throw new RequestError(await extractErrorMessage(response));
    }
  } catch (error) {
    if (error instanceof RequestError) {
      throw error;
    }
  }

  markUnavailable();
  return offlineTutorReply(request);
}

export function resetBackendStateForTests() {
  backendState = 'unknown';
  retryAfter = 0;
}
