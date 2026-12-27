import { localValue, saveLocal } from '../storage/local';
import { cseActivities, cseId, cseProgress, sectionFor } from '../cse100/course';
import { lessonUrl, workspaceUrl, type Path } from './catalog';
import { resumePath } from './learningPath';

const key = 'learning-lab:last-lesson';

// Store only the latest course and activity ids, without titles, queries, notes
// or a history of visits. Always resolve them against the current course list.
export function rememberLesson(workspaceId: string, lessonId: string) {
  saveLocal(key, JSON.stringify({ workspaceId, lessonId }));
}
function lastLesson(): { workspaceId: string; lessonId: string } | undefined {
  try {
    const last = JSON.parse(localValue(key) ?? 'null');
    if (typeof last?.workspaceId === 'string' && typeof last.lessonId === 'string') return last;
  } catch {
    /* Unknown or truncated preference. Fall back to saved progress. */
  }
}

export function recentStudy(paths: Path[]) {
  const last = lastLesson();
  const path =
    paths.find(
      (p) => p.workspace.id === last?.workspaceId && p.lessons.some((l) => l.id === last.lessonId),
    ) ?? resumePath(paths);
  const { draft, checked, next } = cseProgress();
  const activity =
    last?.workspaceId === cseId ? cseActivities.find((a) => a.id === last.lessonId) : undefined;
  if (activity || (!path && (draft || checked.length))) {
    const studio = activity ? activity.id === 'bst' && draft : draft;
    const reopen = activity && !checked.includes(activity.id);
    const item = studio ? cseActivities[3] : reopen ? activity : next;
    return {
      course: 'CSE ' + sectionFor().number,
      title: item.title,
      label: studio ? 'Saved draft' : reopen ? 'Last activity' : 'Next activity',
      url: studio ? item.url + '?stage=code' : item.url,
      action: studio
        ? 'Open draft'
        : item.kind === 'Practice'
          ? 'Restart practice'
          : 'Open activity',
    };
  }
  if (!path) return;
  const open =
    path.workspace.id === last?.workspaceId
      ? path.remaining.find((l) => l.id === last.lessonId)
      : undefined;
  const lesson = open ?? path.remaining[0];
  return {
    course: path.workspace.title,
    title: lesson?.title ?? path.workspace.title,
    label: open ? 'Last lesson' : lesson ? 'Next lesson' : 'Course complete',
    url: lesson ? lessonUrl(path.workspace.id, lesson.id) : workspaceUrl(path.workspace.id),
    action: lesson ? 'Continue' : 'Review lessons',
  };
}
