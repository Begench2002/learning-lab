import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Braces,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Layers3,
  ListChecks,
  Search,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import {
  cseActivities,
  cseProgress,
  cseTitle,
  sectionFor,
  rememberSection,
  sectionName,
  sections,
  type Section,
} from '../cse100/course';
import { SectionLinks, TextbookLinks, studyTip } from '../cse100/StudyResources';
import { pastExams } from '../cse100/content';
import { matches } from '../lib/catalog';
import { CourseBanner, SourceLink } from '../components/CourseLayout';
import { Dialog } from '../components/Dialog';

function SectionPicker({
  current,
  select,
  close,
}: {
  current: Section;
  select: (s: Section) => void;
  close: () => void;
}) {
  const [query, setQuery] = useState('');
  const choices = sections.filter((s) =>
    matches(sectionName(s) + ' ' + s.lecture + ' CSE' + s.number, query),
  );
  return (
    <Dialog title="Choose a UC San Diego section" onClose={close}>
      <p className="dialog-info">
        Choose a listing to see its instructor and public materials. Your independent practice and
        notes stay with the subject across sections.
      </p>
      <label className="search-field">
        <Search />
        <input
          data-focus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Find a section"
          placeholder="Professor, term or course code"
        />
      </label>
      <div className="section-choices">
        {choices.length === 0 && (
          <p className="muted">No matching listing. Try a last name or term.</p>
        )}
        {[true, false].map((upcoming) => {
          const list = choices.filter((s) => !!s.upcoming === upcoming);
          return (
            list.length > 0 && (
              <section key={String(upcoming)}>
                <h3>{upcoming ? 'Winter 2027 listings' : 'Archive · 2022–2026'}</h3>
                {list.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={current.id === s.id}
                    onClick={() => select(s)}
                  >
                    <span>
                      <strong>{s.instructor}</strong>
                      <small>
                        {s.term} · CSE {s.number} · {s.lecture}
                      </small>
                    </span>
                    {s.id === current.id ? <Check /> : <ChevronRight />}
                  </button>
                ))}
              </section>
            )
          );
        })}
      </div>
    </Dialog>
  );
}

function SectionResources({ section }: { section: Section }) {
  const moshiri = section.instructor === 'Niema Moshiri';
  return (
    <aside className="course-aside">
      <section className="panel">
        <h2>
          <BookOpen />
          Section materials
        </h2>
        <SectionLinks section={section} />
      </section>
      <section className="panel">
        <h2>
          <ListChecks />
          How to study
        </h2>
        <p>{studyTip(section)}</p>
        <ol className="study-steps">
          <li>
            <strong>Predict</strong>Choose one step and say what will change.
          </li>
          <li>
            <strong>Trace</strong>Compare your prediction with the diagram.
          </li>
          <li>
            <strong>Check again</strong>Try a fresh input and save one missed decision in your
            notes.
          </li>
        </ol>
        {moshiri && (
          <p>
            Adapted from{' '}
            <a
              href="https://niema.net/How-to-Teach-Online/example.html"
              rel="noreferrer"
              target="_blank"
            >
              Moshiri’s teaching example
            </a>{' '}
            and his{' '}
            <a
              href="https://cseweb.ucsd.edu/classes/wi24/cse100R-a/"
              rel="noreferrer"
              target="_blank"
            >
              Winter 2024 syllabus
            </a>
            .
          </p>
        )}
      </section>
      <details className="panel course-references">
        <summary>Homework and exam prep</summary>
        {section.syllabus && (
          <p>
            The{' '}
            <a href={section.syllabus} target="_blank" rel="noreferrer">
              {section.term} syllabus
            </a>{' '}
            assigned 14% to reading quizzes, 36% to programming assignments, 20% to projects and 30%
            to exams. These weights apply to this archive only.
          </p>
        )}
        {moshiri && (
          <p>
            In{' '}
            <a
              href="https://niema.net/How-to-Teach-Online/example.html#exams"
              target="_blank"
              rel="noreferrer"
            >
              Moshiri’s example
            </a>
            , exam questions vary reading quizzes and conceptual homework questions. Confirm the
            format for your term.
          </p>
        )}
        <h3>Prepare for a coding task</h3>
        <p>
          Pick a missing key and predict the last node visited. Repair the pointer update, then try
          a new key. Keep assessed work separate.
        </p>
        <Link className="text-link" to="/cse100/bst">
          Open the C++ exercise
        </Link>
        <h3>Review without hints</h3>
        <p>
          Practise a collision in a hash table. Cover the explanation and see whether you can
          predict each probe on a fresh input.
        </p>
        <Link className="text-link" to="/cse100/practice?topic=hash">
          Try a probing exercise
        </Link>
      </details>
      <details className="panel course-references">
        <summary>Reading and past exams</summary>
        <p>These are optional resources for independent study.</p>
        <SourceLink url="https://catalog.ucsd.edu/courses/CSE.html#cse100">
          UCSD course catalog
        </SourceLink>
        <TextbookLinks />
        <h3>Exam practice</h3>
        <p>
          These papers come from an older course taught by Professor Kube. Confirm the scope and
          permitted aids for your own exam.
        </p>
        {pastExams.map(([label, url]) => (
          <SourceLink key={url} url={url}>
            {label}
          </SourceLink>
        ))}
      </details>
    </aside>
  );
}

const groups = [
  { name: 'Foundations', icon: BookOpen, items: cseActivities.filter((a) => a.kind === 'Lab') },
  { name: 'C++ studio', icon: Braces, items: cseActivities.filter((a) => a.kind === 'C++ studio') },
  {
    name: 'Practice & solo checks',
    icon: Layers3,
    items: cseActivities.filter((a) => a.kind === 'Practice'),
  },
];

export function CseCourse() {
  const [params, setParams] = useSearchParams();
  const [picker, setPicker] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const requested = params.get('section');
  const section = requested ? sectionFor(requested) : sectionFor();
  const { status, checked, next } = cseProgress();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (requested === section.id) setSaveFailed(!rememberSection(section.id));
  }, [requested, section, retry]);
  return (
    <main className="page-width course-home">
      <CourseBanner
        id="cse100"
        title={cseTitle}
        category={
          <>
            <span className="school">
              <GraduationCap />
              UC San Diego · CSE {section.number}
            </span>
            <span>Independent guide</span>
          </>
        }
        context={
          <>
            <span>
              <UserRound />
              {section.instructor}
            </span>
            <span>
              <CalendarDays />
              {section.term}
              {section.upcoming ? '' : ' · Archive'}
            </span>
          </>
        }
        next={{
          url: next.url,
          label: checked.length === 0 ? 'Start first lab' : 'Continue learning',
        }}
        actions={
          <button className="btn" onClick={() => setPicker(true)}>
            <SlidersHorizontal />
            Change section
          </button>
        }
      />
      {saveFailed && (
        <p role="alert">
          This section is selected for this visit. It couldn’t be saved on your device.{' '}
          <button className="text-link" onClick={() => setRetry((n) => n + 1)}>
            Try again
          </button>
        </p>
      )}
      {picker && (
        <SectionPicker
          current={section}
          select={(s) => {
            setParams({ section: s.id });
            setPicker(false);
          }}
          close={() => setPicker(false)}
        />
      )}
      <div className="course-layout">
        <div className="course-sequence">
          <div className="sequence-head">
            <h2>Learning path</h2>
            <span>{cseActivities.length} activities</span>
          </div>
          <p className="sequence-info">
            A suggested order for independent study. These exercises don’t count toward your UCSD
            grade.
          </p>
          {groups.map(({ name, icon: Icon, items }, i) => (
            <section key={name} className="path-group panel">
              <div className="group-heading">
                <h3>
                  <Icon />
                  {name}
                </h3>
                {!i && <span>{checked.length} of 3 checks passed</span>}
              </div>
              {items.map((a) => {
                const label = status(a);
                const current = a === next;
                return (
                  <Link
                    key={a.id}
                    to={a.url}
                    className="path-row"
                    aria-current={current ? 'step' : undefined}
                  >
                    <span className="row-index">
                      {label === 'Check passed' ? <CheckCircle2 /> : cseActivities.indexOf(a) + 1}
                    </span>
                    <span>
                      <strong>{a.title}</strong>
                      <small>{a.detail}</small>
                    </span>
                    {label ? (
                      <span className="path-label">{label}</span>
                    ) : (
                      current && <span className="path-label">Up next</span>
                    )}
                    <ChevronRight />
                  </Link>
                );
              })}
            </section>
          ))}
        </div>
        <SectionResources section={section} />
      </div>
    </main>
  );
}
