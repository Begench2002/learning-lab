import { localValue, saveLocal } from '../storage/local';
import { readBst } from './bst/storage';
import { labs } from './content';
import offerings from './offerings.json';
import { type Topic } from './practice/model';

// Public UCSD records, checked December 2026. Schedules, syllabi and session
// indexes have different scopes. Keep the link for each claim on its own row.
export type Section = (typeof offerings)[number];
export const sections = offerings;
export const cseTitle = 'Advanced Data Structures';
export const cseId = 'cse100';
export const sectionKey = 'learning-lab:cse100:section';
export const checkKey = (slug: string) => 'cse100:v1:' + slug;
export const practiceKey = (slug: Topic) => 'learning-lab:cse100:attempted:' + slug;

// If storage is full, keep the selected section for this visit so opening a
// lab cannot quietly switch back to a different instructor.
let unsavedSection: string | undefined;
export function rememberSection(id: string) {
  const saved = saveLocal(sectionKey, id);
  unsavedSection = saved ? undefined : id;
  return saved;
}

export function sectionFor(id = unsavedSection ?? localValue(sectionKey)) {
  return sections.find((section) => section.id === id) ?? sections[0];
}

export function sectionName(section: Section) {
  return `CSE ${section.number} · ${section.term} · ${section.instructor}`;
}

export const cseActivities = [
  {
    id: 'search',
    title: 'Cut the search in half',
    detail: 'Compare linear and binary search on a sorted array.',
    kind: 'Lab',
    url: '/cse100/search',
  },
  {
    id: 'access',
    title: 'Follow the pointers',
    detail: 'Find an item by index in a vector and a linked list.',
    kind: 'Lab',
    url: '/cse100/access',
  },
  {
    id: 'trees',
    title: 'Build a shorter tree',
    detail: 'Change the insertion order and compare search costs.',
    kind: 'Lab',
    url: '/cse100/trees',
  },
  {
    id: 'bst',
    title: 'Debug a tree search in C++',
    detail: 'Predict a path, repair a pointer and replay your code.',
    kind: 'C++ studio',
    url: '/cse100/bst',
  },
  {
    id: 'tree',
    title: 'Tree search',
    detail: 'Follow each comparison, including a missing key.',
    kind: 'Practice',
    url: '/cse100/practice',
  },
  {
    id: 'hash',
    title: 'Hash tables',
    detail: 'Probe past a deleted slot and handle wraparound.',
    kind: 'Practice',
    url: '/cse100/practice?topic=hash',
  },
  {
    id: 'graph',
    title: 'Shortest paths',
    detail: 'Choose the next vertex in Dijkstra’s algorithm.',
    kind: 'Practice',
    url: '/cse100/practice?topic=graph',
  },
] as const;

export type Activity = (typeof cseActivities)[number];

export function cseProgress() {
  const checked = labs
    .filter((lab) => localValue(checkKey(lab.slug)) === '1')
    .map((lab) => lab.slug);
  const draft = !!readBst('expression')?.trim();
  const practiced = ['learn', 'code', 'review'].some((s) => readBst(s) === 'yes');
  function status({ id, kind }: Activity) {
    if (kind === 'Lab') return checked.includes(id) ? 'Check passed' : '';
    if (kind === 'C++ studio') return draft ? 'Saved draft' : practiced ? 'Practiced' : '';
    return localValue(practiceKey(id)) === '1' ? 'Attempted' : '';
  }
  // Only the foundation checks count toward the foundation meter. A visited
  // activity, old studio credit or a solo submission never awards a pass here.
  const next = cseActivities.find((a) => !status(a)) ?? cseActivities[4];
  return { checked, draft, status, next };
}
