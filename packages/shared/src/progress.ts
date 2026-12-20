import type { Chapter, LessonProgress, Workspace } from './types.js';

export function lessonCount(workspace: Workspace): number {
  return workspace.chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0);
}

export function completedLessonCount(progress: LessonProgress[]): number {
  return progress.filter((item) => item.completed).length;
}

export function workspaceProgressPercent(workspace: Workspace, progress: LessonProgress[]): number {
  const total = lessonCount(workspace);
  if (total === 0) return 0;
  const completedIds = new Set(progress.filter(
    (item) => item.workspaceId === workspace.id && item.completed,
  ).map(item => item.lessonId));
  const completed = flattenLessons(workspace).filter(({ lesson }) => completedIds.has(lesson.id)).length;
  return Math.round((completed / total) * 100);
}

export function chapterProgressPercent(
  chapter: Chapter,
  workspaceId: string,
  progress: LessonProgress[],
): number {
  if (chapter.lessons.length === 0) return 0;
  const completed = chapter.lessons.filter((lesson) =>
    progress.some(
      (item) => item.workspaceId === workspaceId && item.lessonId === lesson.id && item.completed,
    ),
  ).length;
  return Math.round((completed / chapter.lessons.length) * 100);
}

export function flattenLessons(workspace: Workspace) {
  return workspace.chapters.flatMap((chapter) =>
    chapter.lessons.map((lesson) => ({ chapter, lesson })),
  );
}

export function findLesson(workspace: Workspace, lessonId: string) {
  for (const chapter of workspace.chapters) {
    const lesson = chapter.lessons.find((item) => item.id === lessonId);
    if (lesson) return { chapter, lesson };
  }
  return null;
}
