import {
  flattenLessons,
  workspaceProgressPercent,
  type LessonProgress,
  type Workspace,
} from '@learning-lab/shared';

// Use the current chapter order and omit progress left behind by roadmap edits.
export function learningPath(workspace: Workspace, rows: LessonProgress[]) {
  const lessons = flattenLessons(workspace).map(({ lesson }) => lesson);
  const ids = new Set(lessons.map((lesson) => lesson.id));
  const completed = rows.filter(
    (row) => row.completed && row.workspaceId === workspace.id && ids.has(row.lessonId),
  );
  const done = new Set(completed.map((row) => row.lessonId));
  const remaining = lessons.filter((lesson) => !done.has(lesson.id));
  const lastCompleted = completed.reduce(
    (latest, row) => (row.updatedAt > latest ? row.updatedAt : latest),
    '',
  );
  return {
    workspace,
    lessons,
    done,
    remaining,
    lastCompleted,
    progress: workspaceProgressPercent(workspace, completed),
  };
}

export function resumePath(paths: ReturnType<typeof learningPath>[]) {
  const started = paths
    .filter((path) => path.lastCompleted)
    .sort((a, b) => b.lastCompleted.localeCompare(a.lastCompleted));
  return started.find((path) => path.remaining.length) ?? started[0];
}
