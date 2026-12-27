import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  sampleWorkspaces,
  type AppPreferences,
  type DrawingRecord,
  type FlashcardMastery,
  type LessonProgress,
  type NoteRecord,
  type TutorThread,
  type Workspace,
} from '@learning-lab/shared';

interface LearningLabDb extends DBSchema {
  workspaces: { key: string; value: Workspace };
  progress: { key: string; value: LessonProgress & { id: string } };
  notes: { key: string; value: NoteRecord };
  drawings: { key: string; value: DrawingRecord };
  tutor: { key: string; value: TutorThread };
  mastery: { key: string; value: FlashcardMastery & { id: string } };
  preferences: { key: string; value: AppPreferences };
  files: { key: string; value: { id: string; workspaceId: string; blob: Blob; name: string } };
}

const DB_NAME = 'learning-lab';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<LearningLabDb>> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<LearningLabDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('workspaces', { keyPath: 'id' });
        db.createObjectStore('progress', { keyPath: 'id' });
        db.createObjectStore('notes', { keyPath: 'id' });
        db.createObjectStore('drawings', { keyPath: 'id' });
        db.createObjectStore('tutor', { keyPath: 'id' });
        db.createObjectStore('mastery', { keyPath: 'id' });
        db.createObjectStore('preferences');
        db.createObjectStore('files', { keyPath: 'id' });
      },
    }).catch((error) => {
      // A transient IndexedDB failure must not poison later attempts to open the library.
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

function progressKey(workspaceId: string, lessonId: string) {
  return `${workspaceId}:${lessonId}`;
}

function masteryKey(workspaceId: string, componentId: string, cardId: string) {
  return `${workspaceId}:${componentId}:${cardId}`;
}

export async function seedSampleWorkspaces() {
  const db = await getDb();
  for (const sample of sampleWorkspaces) {
    const existing = await db.get('workspaces', sample.id);
    if (!existing) {
      await db.put('workspaces', sample);
    }
  }
}

export async function listWorkspaces(): Promise<Workspace[]> {
  const db = await getDb();
  const items = await db.getAll('workspaces');
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getWorkspace(id: string): Promise<Workspace | undefined> {
  const db = await getDb();
  return db.get('workspaces', id);
}

export async function saveWorkspace(workspace: Workspace): Promise<void> {
  const db = await getDb();
  await db.put('workspaces', { ...workspace, updatedAt: new Date().toISOString() });
}

export async function deleteWorkspace(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('workspaces', id);
}

export async function listProgress(): Promise<LessonProgress[]> {
  return (await getDb()).getAll('progress');
}

export async function getProgress(workspaceId: string): Promise<LessonProgress[]> {
  const all = await listProgress();
  return all.filter((item) => item.workspaceId === workspaceId);
}

export async function setLessonCompleted(
  workspaceId: string,
  lessonId: string,
  completed: boolean,
): Promise<void> {
  const db = await getDb();
  const record: LessonProgress & { id: string } = {
    id: progressKey(workspaceId, lessonId),
    workspaceId,
    lessonId,
    completed,
    updatedAt: new Date().toISOString(),
  };
  await db.put('progress', record);
}

export async function getNote(workspaceId: string, lessonId?: string): Promise<NoteRecord | undefined> {
  const db = await getDb();
  const id = lessonId ? `${workspaceId}:${lessonId}` : `${workspaceId}:workspace`;
  return db.get('notes', id);
}

export async function saveNote(workspaceId: string, body: string, lessonId?: string): Promise<void> {
  const db = await getDb();
  const id = lessonId ? `${workspaceId}:${lessonId}` : `${workspaceId}:workspace`;
  await db.put('notes', {
    id,
    workspaceId,
    lessonId,
    body,
    updatedAt: new Date().toISOString(),
  });
}

export async function getDrawing(
  workspaceId: string,
  lessonId: string,
  canvasId: string,
): Promise<DrawingRecord | undefined> {
  const db = await getDb();
  return db.get('drawings', `${workspaceId}:${lessonId}:${canvasId}`);
}

export async function saveDrawing(record: DrawingRecord): Promise<void> {
  const db = await getDb();
  await db.put('drawings', record);
}

export async function getTutorThread(
  workspaceId: string,
  lessonId: string,
): Promise<TutorThread | undefined> {
  const db = await getDb();
  return db.get('tutor', `${workspaceId}:${lessonId}`);
}

export async function saveTutorThread(thread: TutorThread): Promise<void> {
  const db = await getDb();
  await db.put('tutor', thread);
}

export async function getMastery(workspaceId: string, componentId: string): Promise<FlashcardMastery[]> {
  const db = await getDb();
  const all = await db.getAll('mastery');
  return all.filter((item) => item.workspaceId === workspaceId && item.componentId === componentId);
}

export async function saveMastery(record: FlashcardMastery): Promise<void> {
  const db = await getDb();
  await db.put('mastery', {
    ...record,
    id: masteryKey(record.workspaceId, record.componentId, record.cardId),
  });
}

const defaultPreferences: AppPreferences = {
  theme: 'system',
  leftPanelOpen: true,
  rightPanelOpen: false,
};

export async function getPreferences(): Promise<AppPreferences> {
  const db = await getDb();
  return (await db.get('preferences', 'app')) ?? defaultPreferences;
}

// Changing a panel and changing theme can happen together. Merge in one transaction.
export async function savePreferences(changes: Partial<AppPreferences>): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('preferences', 'readwrite');
  const current = (await tx.store.get('app')) ?? defaultPreferences;
  await tx.store.put({ ...current, ...changes }, 'app');
  await tx.done;
}

export async function saveUploadedFile(workspaceId: string, file: File): Promise<string> {
  const db = await getDb();
  const id = `${workspaceId}:${file.name}:${file.size}`;
  await db.put('files', { id, workspaceId, blob: file, name: file.name });
  return id;
}

export async function resetDatabaseForTests() {
  const db = await getDb();
  await Promise.all([
    db.clear('workspaces'),
    db.clear('progress'),
    db.clear('notes'),
    db.clear('drawings'),
    db.clear('tutor'),
    db.clear('mastery'),
    db.clear('preferences'),
    db.clear('files'),
  ]);
}
