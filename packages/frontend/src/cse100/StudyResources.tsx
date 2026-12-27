import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Dialog } from '../components/Dialog';
import { SourceLink } from '../components/CourseLayout';
import { sectionName, type Section } from './course';
import { textbook } from './content';

// Chapter numbers and lesson URLs refer to Cogniterra course 330. These
// pairings are independent suggestions, separate from a section's syllabus.
const complexity = ['1.3 · Complexity classes', 36400, 28140] as const;
const arrays = ['2.1 · Array lists', 36902, 28666] as const;
const lists = ['2.2 · Linked lists', 36901, 28667] as const;
const searchTrees = ['3.3 · Binary search trees', 37505, 29253] as const;
const average = ['3.4 · Average search cost', 37506, 29254] as const;
const dijkstra = ['4.5 · Dijkstra’s algorithm', 37513, 29275] as const;
const hashing = ['5.3 · Hash tables', 37530, 29284] as const;
const collisions = ['5.4 · Collision probability', 37539, 29285] as const;
const probing = ['5.5 · Linear probing', 37532, 29286] as const;

const readings: Record<string, readonly (readonly [string, number, number])[]> = {
  search: [complexity, arrays],
  access: [arrays, lists],
  trees: [searchTrees, average],
  bst: [searchTrees, average],
  tree: [searchTrees, average],
  hash: [hashing, collisions, probing],
  graph: [dijkstra],
  all: [complexity, arrays, lists, searchTrees, average, dijkstra, hashing, collisions, probing],
};

export function TextbookLinks({ id = 'all' }: { id?: string }) {
  return (
    <>
      <SourceLink url={textbook}>Data Structures · Moshiri &amp; Izhikevich</SourceLink>
      {(readings[id] ?? []).map(([title, lesson, unit]) => (
        <SourceLink
          key={lesson}
          url={`https://cogniterra.org/lesson/${lesson}/step/1?unit=${unit}`}
        >
          {title}
        </SourceLink>
      ))}
    </>
  );
}

export function SectionLinks({ section }: { section: Section }) {
  return (
    <>
      <SourceLink url={section.record}>
        {section.upcoming ? 'UCSD course listing' : 'Archived UCSD listing'} · {section.lecture}
      </SourceLink>
      {section.syllabus ? (
        <SourceLink url={section.syllabus}>Archived syllabus</SourceLink>
      ) : (
        <p>
          We couldn’t verify a public syllabus for this section. Check the course site for
          deadlines, exam rules and permitted help.
        </p>
      )}
      {section.sessions && (
        <SourceLink url={section.sessions}>Session index · {section.term}</SourceLink>
      )}
      {section.id === 'WI26-100-A00' && (
        <SourceLink url="https://podcast.ucsd.edu/watch/wi26/cse100_a01">
          Discussion index · Winter 2026
        </SourceLink>
      )}
      {section.instructor === 'Niema Moshiri' && (
        <SourceLink url="https://niema.net/teaching/">Moshiri’s teaching archive</SourceLink>
      )}
    </>
  );
}

export function ReadingButton({ id, section }: { id: string; section: Section }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="btn reading-button"
        aria-label="Reading"
        title="Reading"
        onClick={() => setOpen(true)}
      >
        <BookOpen />
        <span>Reading</span>
      </button>
      {open && (
        <Dialog
          title="Reading for this activity"
          onClose={() => setOpen(false)}
          className="reading-dialog"
        >
          <p className="dialog-info">
            Suggested textbook sections for independent study. Follow your instructor’s reading list
            for graded work.
          </p>
          <TextbookLinks id={id} />
          <h3>{sectionName(section)}</h3>
          <SectionLinks section={section} />
          <div className="dialog-actions">
            <button className="btn btn-primary" onClick={() => setOpen(false)}>
              Back to study
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function studyTip(section: Section) {
  switch (section.instructor) {
    case 'Niema Moshiri':
      return 'Use a short reading quiz before class. Rebuild a programming exercise with a different input, then try a solo check without hints.';
    case 'Debashis Sahoo':
      return 'Pair a lecture with the discussion from the same week. Pause at one operation, draw your predicted state and compare it with the next step.';
    case 'Paul (Yingjun) Cao':
      return 'Between sessions, write one small test before coding. Compare your trace with the expected path and explain its cost.';
    case 'Andrew Leverentz':
      return 'For a short summer session, try one example after each meeting. Redo the trickiest decision from memory before the next one.';
    case 'H M Zabir Haque':
      return 'Practise a trace using only the keyboard. Work through it again without hints, then take the first unexpected step to discussion.';
    default:
      return 'Predict one decision, trace what happens and try again with a fresh input.';
  }
}
