import type { HealthResponse, LearnRequest, TutorRequest, TutorResponse, Workspace } from '@learning-lab/shared';

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return parseJson(await fetch('/api/health'));
}

export async function createLearningWorkspace(request: LearnRequest): Promise<Workspace> {
  return parseJson(
    await fetch('/api/learn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    }),
  );
}

export async function askTutor(request: TutorRequest): Promise<TutorResponse> {
  return parseJson(
    await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    }),
  );
}
