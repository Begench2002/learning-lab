import {
  computerArchitectureWorkspace,
  sanskritWorkspace,
  type Personalization,
} from '@learning-lab/shared';
import { sectionFor, sections } from '../cse100/course';
import { workspaceUrl } from './catalog';

const school = /^(ucsd|uc san diego|university of california,? san diego)$/i;
const code =
  /^(?:(?:ucsd|uc san diego)\s+)?cse\s*100(r)?(?:\s*[-·:–]?\s*advanced data structures)?$/i;
const normalize = (s: string) => s.trim().toLowerCase().replaceAll(/\s+/g, ' ');

// Resolve a known course only if the whole request fits. Never drop an attachment,
// another school's matching course number or the learner's individual objectives.
export function courseMatch(goal: string, p: Personalization = {}): string | undefined {
  const topic = normalize(goal);
  const name = normalize(p.courseName ?? '');
  const university = normalize(p.university ?? '');
  if (!Object.values(p).some((v) => v?.trim())) {
    if (/^(?:teach me |i want to learn )?sanskrit$/.test(topic))
      return workspaceUrl(sanskritWorkspace.id);
    if (/^(?:teach me |i want to learn )?computer architecture(?: from scratch)?$/.test(topic))
      return workspaceUrl(computerArchitectureWorkspace.id);
  }
  if (
    p.studyTime?.trim() ||
    p.learningObjectives?.trim() ||
    p.knowledgeLevel?.trim() ||
    (university && !school.test(university))
  )
    return;
  const number = topic.match(code) || name.match(code);
  if (!number) return;
  for (const label of [topic, name]) {
    if (!label || label === 'advanced data structures') continue;
    const parsed = label.match(code);
    if (!parsed || !!parsed[1] !== !!number[1]) return;
  }
  const instructor = normalize(p.professor ?? '').replace(/^(professor|prof\.?|dr\.?)\s+/, '');
  const term = normalize(p.academicTerm ?? '');
  const matches = sections.filter(
    (s) =>
      s.number === (number[1] ? '100R' : '100') &&
      (!term || s.term.toLowerCase() === term) &&
      (!instructor ||
        s.instructor.toLowerCase() === instructor ||
        s.instructor.toLowerCase().split(' ').at(-1) === instructor),
  );
  if (!matches.length || (term && matches.length > 1)) return;
  const current = sectionFor();
  if (matches.includes(current)) return '/cse100';
  return '/cse100?section=' + matches[0].id;
}
