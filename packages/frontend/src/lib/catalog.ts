import { useEffect, useState } from 'react';
import {
  safeParseInteractiveSpec,
  type Workspace,
  type InteractiveType,
} from '@learning-lab/shared';
import {
  cseActivities,
  cseTitle,
  sectionFor,
  sectionName,
  sections,
  type Section,
} from '../cse100/course';
import { listProgress, listWorkspaces, seedSampleWorkspaces } from '../storage/db';
import { learningPath } from './learningPath';

export type Path = ReturnType<typeof learningPath>;
export const workspaceUrl = (id: string) => `/workspace/${encodeURIComponent(id)}`;
export const lessonUrl = (id: string, lesson: string) =>
  `${workspaceUrl(id)}/lesson/${encodeURIComponent(lesson)}`;
export function useCatalog() {
  const [paths, setPaths] = useState<Path[] | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setError(false);
    async function load() {
      await seedSampleWorkspaces();
      const [items, progress] = await Promise.all([listWorkspaces(), listProgress()]);
      if (!active) return;
      const byCourse = new Map<string, typeof progress>();
      for (const row of progress) {
        const group = byCourse.get(row.workspaceId);
        if (group) group.push(row);
        else byCourse.set(row.workspaceId, [row]);
      }
      setPaths(items.map((item) => learningPath(item, byCourse.get(item.id) ?? [])));
    }
    void load().catch(() => {
      if (active) setError(true);
    });
    return () => {
      active = false;
    };
  }, [retry]);
  return { paths, error, reload: () => setRetry((n) => n + 1) };
}

export function classInfo({ personalization: p }: Workspace) {
  return [p?.university, p?.courseName, p?.professor, p?.academicTerm].filter(Boolean).join(' · ');
}

export function matches(value: string, words: string) {
  const haystack = value.toLocaleLowerCase();
  return words
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export type Result = {
  title: string;
  detail: string;
  url: string;
  category: string;
  keywords?: string;
};

export function searchResults(paths: Path[], query: string): Result[] {
  const current = sectionFor();
  const course = (s: Section): Result => ({
    title: cseTitle,
    detail: 'UC San Diego · ' + sectionName(s),
    category: 'Course',
    keywords: `UCSD CSE${s.number} ${s.lecture}${s.upcoming ? '' : ' archive'}`,
    url: s.id === current.id ? '/cse100' : '/cse100?section=' + s.id,
  });
  const cse = course(current);
  const result: Result[] = [
    cse,
    ...paths.map(({ workspace: w }) => ({
      title: w.title,
      detail: classInfo(w) || `${w.chapters.length} chapters`,
      keywords: w.topic,
      url: workspaceUrl(w.id),
      category: 'Course',
    })),
    ...cseActivities.map((a) => ({
      title: a.title,
      detail: 'CSE ' + current.number + ' · ' + a.kind,
      url: a.url,
      category: 'Activity',
      keywords: 'UCSD ' + a.detail,
    })),
    ...paths.flatMap(({ workspace: w, lessons }) =>
      lessons.map((lesson) => ({
        title: lesson.title,
        detail: w.title,
        category: 'Lesson',
        url: lessonUrl(w.id, lesson.id),
      })),
    ),
  ];
  const filtered = (r: Result) => matches([r.title, r.detail, r.keywords].join(' '), query);
  const hits = result.filter(filtered);
  // Surface a matching archive when someone searches a different professor,
  // section or term, without filling a general course query with duplicate hits.
  if (query.trim() && !filtered(cse)) hits.push(...sections.map(course).filter(filtered));
  return hits;
}

const formats: Record<InteractiveType, string> = {
  'binary-converter': 'Binary lab',
  'math-graph': 'Graph',
  'sorting-visualizer': 'Sorting',
  flashcards: 'Flashcards',
  'multiple-choice': 'Quiz',
  'drawing-canvas': 'Sketch',
};
export function activities({ workspace, lessons }: Path) {
  return lessons.flatMap((lesson) =>
    lesson.blocks.flatMap((block) => {
      if (block.type !== 'interactive') return [];
      const spec = safeParseInteractiveSpec(workspace.interactives[block.componentId]).data;
      if (!spec) return [];
      return [
        {
          title: spec.title || lesson.title,
          category: formats[spec.type],
          detail: lesson.title,
          url:
            lessonUrl(workspace.id, lesson.id) +
            '?activity=' +
            encodeURIComponent(block.componentId),
        },
      ];
    }),
  );
}
