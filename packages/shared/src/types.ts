export type Provenance = 'sample' | 'live' | 'demo';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Personalization {
  university?: string;
  courseName?: string;
  professor?: string;
  academicTerm?: string;
  knowledgeLevel?: string;
  learningObjectives?: string;
  studyTime?: string;
}

export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  authors?: string;
  publisher?: string;
  year?: string;
  snippet?: string;
  passages?: string[];
  authorityScore: number;
  kind: 'uploaded' | 'link' | 'research';
}

export interface CitationRef {
  sourceId: string;
  label?: string;
}

export interface EvidenceFlag {
  kind: 'insufficient' | 'conflict';
  claim: string;
  detail: string;
  sourceIds: string[];
}

export type ContentBlock =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'math'; latex: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'callout'; tone: 'note' | 'insight' | 'warning'; title?: string; text: string }
  | { type: 'quote'; text: string; sourceId?: string }
  | { type: 'interactive'; componentId: string }
  | { type: 'citations'; sourceIds: string[] };

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  objectives: string[];
  estimatedMinutes: number;
  prerequisites: string[];
  blocks: ContentBlock[];
  interactiveIds: string[];
}

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  objectives: string[];
  estimatedMinutes: number;
  prerequisites: string[];
  lessons: Lesson[];
}

export interface UploadedMaterial {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  textExcerpt?: string;
  addedAt: string;
}

export interface LinkedMaterial {
  id: string;
  url: string;
  title?: string;
  addedAt: string;
}

export interface Workspace {
  id: string;
  title: string;
  topic: string;
  provenance: Provenance;
  summary: string;
  personalization?: Personalization;
  chapters: Chapter[];
  sources: ResearchSource[];
  evidenceFlags: EvidenceFlag[];
  uploads: UploadedMaterial[];
  links: LinkedMaterial[];
  interactives: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  generationNotes?: string[];
}

export interface LessonProgress {
  workspaceId: string;
  lessonId: string;
  completed: boolean;
  quizScore?: number;
  updatedAt: string;
}

export interface NoteRecord {
  id: string;
  workspaceId: string;
  lessonId?: string;
  body: string;
  updatedAt: string;
}

export interface DrawingStroke {
  tool: 'pen' | 'highlighter' | 'eraser';
  color: string;
  width: number;
  points: Array<{ x: number; y: number; pressure?: number }>;
}

export interface DrawingRecord {
  id: string;
  workspaceId: string;
  lessonId: string;
  canvasId: string;
  background: 'blank' | 'grid' | 'lined';
  strokes: DrawingStroke[];
  updatedAt: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  citations?: CitationRef[];
  mode: 'live' | 'offline';
}

export interface TutorThread {
  id: string;
  workspaceId: string;
  lessonId: string;
  messages: TutorMessage[];
  updatedAt: string;
}

export interface FlashcardMastery {
  workspaceId: string;
  lessonId: string;
  componentId: string;
  cardId: string;
  status: 'new' | 'learning' | 'mastered';
  updatedAt: string;
}

export interface AppPreferences {
  theme: ThemePreference;
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
}

export interface LearnRequest {
  topic: string;
  personalization?: Personalization;
  links?: string[];
  documents?: Array<{ name: string; mimeType: string; textExcerpt?: string }>;
}

export interface TutorRequest {
  workspaceId: string;
  lessonId: string;
  message: string;
  selectedText?: string;
  action?: 'ask' | 'hint' | 'explain' | 'check';
  lessonTitle: string;
  lessonText: string;
  sources: ResearchSource[];
  learnerActivity?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface TutorResponse {
  mode: 'live' | 'offline';
  reply: string;
  citations: CitationRef[];
  evidenceFlags?: EvidenceFlag[];
}

export interface HealthResponse {
  ok: true;
  service: string;
  liveAi: boolean;
  liveSearch: boolean;
  provenanceHint: 'live' | 'offline';
}
