import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  Search,
  LayoutGrid,
  PencilRuler,
  Layers3,
  ListChecks,
  FlaskConical,
} from 'lucide-react';
import { activities, classInfo, matches, useCatalog, workspaceUrl } from '../lib/catalog';
import { CourseArt } from '../components/CourseArt';
import { cseActivities, cseTitle, sectionFor, sectionName } from '../cse100/course';

const formats = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'labs', label: 'Labs', icon: FlaskConical },
  { id: 'quiz', label: 'Quizzes', icon: ListChecks },
  { id: 'cards', label: 'Flashcards', icon: Layers3 },
  { id: 'sketch', label: 'Sketches', icon: PencilRuler },
];

function activityFormat(category: string) {
  if (category === 'Quiz') return 'quiz';
  if (category === 'Flashcards') return 'cards';
  if (category === 'Sketch') return 'sketch';
  return 'labs';
}

export function PracticePage() {
  const { paths, error, reload } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const section = sectionFor();
  const groups = [
    {
      id: 'cse100',
      title: cseTitle,
      info: 'UC San Diego · ' + sectionName(section),
      url: '/cse100',
      tasks: cseActivities.map((a) => ({
        title: a.title,
        detail: a.detail,
        url: a.url,
        category: a.kind,
      })),
    },
    ...(paths ?? []).map((path) => ({
      id: path.workspace.id,
      title: path.workspace.title,
      info: classInfo(path.workspace),
      url: workspaceUrl(path.workspace.id),
      tasks: activities(path),
    })),
  ];
  const filter = groups.find((group) => group.id === params.get('course'));
  // Preserve both choices if the learner selects a course before the previous
  // navigation has rendered. Respect the URL again on back/forward.
  const selection = useRef(params);
  useLayoutEffect(() => {
    selection.current = params;
  }, [params]);
  const format = formats.find((f) => f.id === params.get('format')) ?? formats[0];
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(selection.current);
    if (value) next.set(key, value);
    else next.delete(key);
    selection.current = next;
    setParams(next, { replace: true });
  };
  const matching = groups.flatMap((g) => {
    if (filter && g.id !== filter.id) return [];
    const tasks = g.tasks.filter((t) =>
      matches([g.title, g.info, t.title, t.detail, t.category].join(' '), query),
    );
    return tasks.length ? [{ ...g, tasks }] : [];
  });

  const tasks = matching.flatMap((g) => g.tasks);
  const visible = matching
    .map((group) => ({
      ...group,
      tasks: group.tasks.filter(
        (t) => format.id === 'all' || activityFormat(t.category) === format.id,
      ),
    }))
    .filter((g) => g.tasks.length);
  const count = visible.reduce((n, group) => n + group.tasks.length, 0);

  return (
    <main className="page-width directory">
      <div className="directory-title">
        <div>
          <h1>Practice</h1>
          <p>Pick a skill to work on. Each activity opens in its lesson.</p>
        </div>
      </div>
      <div className="directory-filters">
        <label className="search-field">
          <Search />
          <input
            aria-label="Find an activity"
            type="search"
            placeholder="Find a skill, exercise or quiz"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          className="input"
          aria-label="Filter practice by course"
          value={filter?.id ?? ''}
          onChange={(e) => setFilter('course', e.target.value)}
        >
          <option value="">All courses</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </div>
      <div role="group" aria-label="Activity type" className="activity-filters">
        {formats.map(({ id, label, icon: Icon }) => {
          const total =
            id === 'all'
              ? tasks.length
              : tasks.filter((t) => activityFormat(t.category) === id).length;
          if (!total && format.id !== id && id !== 'all') return null;
          return (
            <button
              key={id}
              aria-pressed={format.id === id}
              onClick={() => setFilter('format', id === 'all' ? '' : id)}
            >
              <Icon />
              {label}
              <span aria-hidden="true">{total}</span>
            </button>
          );
        })}
      </div>
      <p className="sr-only" role="status">
        {count} {count === 1 ? 'activity' : 'activities'} found
      </p>
      {error && (
        <p role="alert">
          Saved courses are unavailable.{' '}
          <button className="text-link" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {!paths && !error && <p>Loading activities…</p>}
      {paths && !visible.length && (
        <div className="empty-state panel">
          <h2>No activities found</h2>
          <p>
            {query || format.id !== 'all'
              ? 'Try another skill or activity type.'
              : 'This course doesn’t have interactive exercises yet.'}
          </p>
          <button
            className="text-link"
            onClick={() => {
              setParams({});
              setQuery('');
            }}
          >
            Show all activities
          </button>
        </div>
      )}
      {visible.map((g) => (
        <section className="activity-group" key={g.id}>
          <div className="activity-intro">
            <CourseArt id={g.id} title={g.title} />
            <div>
              <h2>
                <Link to={g.url}>{g.title}</Link>
              </h2>
              {g.info && <p>{g.info}</p>}
              <small>
                {g.tasks.length} {g.tasks.length === 1 ? 'activity' : 'activities'}
              </small>
            </div>
          </div>
          <div className="activity-rows panel">
            {g.tasks.map((t) => (
              <Link key={t.url} to={t.url} className="path-row">
                <span className="activity-type">{t.category}</span>
                <span>
                  <strong>{t.title}</strong>
                  {t.detail !== t.title && <small>{t.detail}</small>}
                </span>
                <ChevronRight />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
