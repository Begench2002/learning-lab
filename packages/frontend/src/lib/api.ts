import {
  createDemoWorkspace,
  offlineTutorReply,
  type HealthResponse,
  type LearnRequest,
  type TutorRequest,
  type TutorResponse,
  type Workspace,
} from '@learning-lab/shared';

const API_BASE = import.meta.env.VITE_API_BASE ?? '';
const REQUEST_TIMEOUT_MS = 4000;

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

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(apiUrl(path), { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function isClientError(status: number): boolean {
  return status >= 400 && status < 500 && status !== 404 && status !== 405;
}

export async function fetchHealth(): Promise<HealthResponse> {
  try {
    const response = await apiFetch('/api/health');
    if (!response.ok) {
      backendState = 'down';
      return OFFLINE_HEALTH;
    }
    backendState = 'up';
    return (await response.json()) as HealthResponse;
  } catch {
    backendState = 'down';
    return OFFLINE_HEALTH;
  }
}

async function backendAvailable(): Promise<boolean> {
  if (backendState === 'unknown') {
    await fetchHealth();
  }
  return backendState === 'up';
}

function localDemoWorkspace(request: LearnRequest): Workspace {
  return createDemoWorkspace(request, [], [
    'Live research was unavailable, so this workspace was created locally as a demo.',
  ]);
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
      return (await response.json()) as Workspace;
    }
    if (isClientError(response.status)) {
      const detail = await response.text();
      throw new Error(detail || `Request failed (${response.status})`);
    }
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith('Request failed') || error.message.startsWith('{'))) {
      throw error;
    }
  }

  backendState = 'down';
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
      return (await response.json()) as TutorResponse;
    }
    if (isClientError(response.status)) {
      const detail = await response.text();
      throw new Error(detail || `Request failed (${response.status})`);
    }
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith('Request failed') || error.message.startsWith('{'))) {
      throw error;
    }
  }

  backendState = 'down';
  return offlineTutorReply(request);
}

export function resetBackendStateForTests() {
  backendState = 'unknown';
}
