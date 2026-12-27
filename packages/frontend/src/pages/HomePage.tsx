import { localValue, saveLocal } from '../storage/local';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Braces,
  ChevronRight,
  Clock3,
  Cpu,
  GraduationCap,
  Languages,
  LayoutGrid,
  List,
  Network,
  type LucideIcon,
} from 'lucide-react';
import plane from '../art/flight.svg';
import { GoalComposer } from '../components/GoalComposer';
import { CourseArt } from '../components/CourseArt';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { cseProgress, sectionFor, cseTitle, cseActivities } from '../cse100/course';
import { recentStudy } from '../lib/recent';
import { classInfo, lessonUrl, useCatalog, workspaceUrl, type Path } from '../lib/catalog';

const shortcuts = [
  {
    id: 'sample-computer-architecture',
    lesson: 'ca-l1',
    title: 'Build a number from bits',
    icon: Cpu,
    style: 'purple',
  },
  {
    id: 'sample-sanskrit',
    lesson: 'sa-l1',
    title: 'Meet the first two vowels',
    icon: Languages,
    style: 'orange',
  },
];

function CourseCard({ path }: { path?: Path }) {
  const section = sectionFor();
  const { checked } = cseProgress();
  const id = path?.workspace.id ?? 'cse100';
  const title = path?.workspace.title ?? cseTitle;
  const minutes = path?.lessons.reduce((n, lesson) => n + lesson.estimatedMinutes, 0) ?? 0;
  const details = path ? classInfo(path.workspace) : section.instructor + ' · ' + section.term;
  const progress = path ? path.done.size : checked.length;
  const total = path ? path.lessons.length : 3;
  return (
    <Link className="course-card" to={path ? workspaceUrl(id) : '/cse100'}>
      <CourseArt id={id} title={title} />
      <div className="course-preview">
        <div className="course-category">
          {path ? (
            <ProvenanceBadge provenance={path.workspace.provenance} />
          ) : (
            <span className="school">
              <GraduationCap />
              UC San Diego · CSE {section.number}
            </span>
          )}
          <ArrowUpRight />
        </div>
        <h3>{title}</h3>
        {details && <p className="course-context">{details}</p>}
        <div className="course-stats">
          {progress > 0 ? (
            <>
              <progress
                value={progress}
                max={total}
                aria-label={path ? 'Lessons complete' : 'Foundation checks passed'}
              />
              {progress}/{total} {path ? 'lessons' : 'checks'}
            </>
          ) : path ? (
            <>
              <span>
                <BookOpen />
                {total} {total === 1 ? 'lesson' : 'lessons'}
              </span>
              {!!minutes && (
                <span>
                  <Clock3 />
                  {formatMinutes(minutes)}
                </span>
              )}
            </>
          ) : (
            <>
              <span>
                <BookOpen />
                {cseActivities.length} activities
              </span>
              <span>Independent guide</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

function formatMinutes(minutes: number) {
  if (minutes < 60) return minutes + ' min';
  return Math.floor(minutes / 60) + ' hr' + (minutes % 60 ? ' ' + (minutes % 60) + ' min' : '');
}

function QuickLink({
  to,
  title,
  course,
  icon: Icon,
  style,
}: {
  to: string;
  title: string;
  course: string;
  style: string;
  icon: LucideIcon;
}) {
  return (
    <Link to={to} className="quick-link">
      <span className={'small-icon ' + style}>
        <Icon />
      </span>
      <span>
        <small>{course}</small>
        <strong>{title}</strong>
      </span>
      <ChevronRight />
    </Link>
  );
}

function Resume({ study }: { study: NonNullable<ReturnType<typeof recentStudy>> }) {
  return (
    <Link to={study.url} className="resume-link">
      <small>
        {study.label}
        {study.course !== study.title ? ' · ' + study.course : ''}
      </small>
      <h1>{study.title}</h1>
      <span className="btn btn-primary">
        {study.action}
        <ArrowRight />
      </span>
      <img src={plane} alt="" />
    </Link>
  );
}

export function HomePage() {
  const { paths, error, reload } = useCatalog();
  const [list, setList] = useState(() => localValue('learning-lab:list') === 'yes');
  const custom = paths?.filter((p) => p.workspace.provenance !== 'sample');
  const samples = paths?.filter((p) => p.workspace.provenance === 'sample');
  const study = paths && recentStudy(paths);
  return (
    <main className="library page-width">
      <div className={study ? 'returning' : undefined}>
        {study && <Resume study={study} />}
        <GoalComposer returning={!!study} />
      </div>
      <section aria-labelledby="courses">
        <div className="section-header">
          <h2 id="courses">My courses</h2>
          <div role="group" className="view-switch" aria-label="Course view">
            {[false, true].map((value) => {
              const Icon = value ? List : LayoutGrid;
              const label = value ? 'List view' : 'Grid view';
              return (
                <button
                  key={label}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={list === value}
                  onClick={() => {
                    setList(value);
                    saveLocal('learning-lab:list', value ? 'yes' : 'no');
                  }}
                >
                  <Icon />
                </button>
              );
            })}
          </div>
        </div>
        {error && (
          <div role="alert">
            Couldn’t read saved lessons. Check that storage is enabled.{' '}
            <button className="text-link" onClick={reload}>
              Try again
            </button>
          </div>
        )}
        {!paths && !error && <p className="muted">Opening your library…</p>}
        <div className={list ? 'course-grid list-view' : 'course-grid'}>
          {custom?.map((path) => (
            <CourseCard key={path.workspace.id} path={path} />
          ))}
          <CourseCard />
          {samples?.map((path) => (
            <CourseCard key={path.workspace.id} path={path} />
          ))}
        </div>
      </section>
      <section aria-labelledby="quick">
        <div className="section-header">
          <h2 id="quick">Quick practice</h2>
          <Link to="/practice" className="text-link">
            View all <ArrowRight />
          </Link>
        </div>
        <div className="quick-list">
          <QuickLink
            to="/cse100/bst"
            title="Debug a tree search in C++"
            course="CSE 100"
            icon={Braces}
            style="blue"
          />
          <QuickLink
            to="/cse100/practice"
            title="Trees, hash tables and shortest paths"
            course="CSE 100 practice"
            icon={Network}
            style="aqua"
          />
          {shortcuts.map(({ id, lesson, ...props }) => {
            const path = paths?.find(({ workspace }) => workspace.id === id);
            if (!path?.lessons.some((l) => l.id === lesson)) return null;
            return (
              <QuickLink
                {...props}
                to={lessonUrl(id, lesson)}
                key={id}
                course={id === 'sample-sanskrit' ? 'Sanskrit' : 'Computer architecture'}
              />
            );
          })}
        </div>
      </section>
    </main>
  );
}
