import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, NotebookPen, Plus, Search, Layers3 } from 'lucide-react';
import { type NoteRecord } from '@learning-lab/shared';
import { cseActivities, cseId, cseTitle, sectionFor } from '../cse100/course';
import { CourseArt } from '../components/CourseArt';
import { Dialog } from '../components/Dialog';
import { RecallPractice } from '../components/RecallPractice';
import { NoteEditor } from '../components/NoteEditor';
import { listNotes } from '../storage/db';
import { classInfo, lessonUrl, matches, useCatalog, workspaceUrl } from '../lib/catalog';

type Selection = Pick<NoteRecord, 'workspaceId' | 'lessonId'>;

const prompts: Partial<Record<string, string>> = {
  cse100: 'Why can I discard half a sorted array after one comparison?',
  'sample-computer-architecture': 'What changes when I flip a single bit?',
  'sample-sanskrit': 'How would I explain the difference between द and द्?',
};

export function NotebookPage() {
  const { paths, error, reload } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [notes, setNotes] = useState<NoteRecord[]>();
  const [edit, setEdit] = useState<Selection>();
  const [review, setReview] = useState(false);
  const [adding, setAdding] = useState(false);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState('');
  const section = sectionFor();
  const courses = [
    {
      id: cseId,
      title: 'CSE ' + section.number + ' · ' + cseTitle,
      detail: 'UC San Diego · ' + section.instructor + ' · ' + section.term,
      url: '/cse100',
      lessons: cseActivities,
    },
    ...(paths ?? []).map(({ workspace: w, lessons }) => ({
      id: w.id,
      title: w.title,
      detail: classInfo(w),
      url: workspaceUrl(w.id),
      lessons: lessons.map((l) => ({ id: l.id, title: l.title, url: lessonUrl(w.id, l.id) })),
    })),
  ];
  const filter = courses.find((c) => c.id === params.get('course'));
  const course = courses.find((c) => c.id === edit?.workspaceId);
  const lesson = course?.lessons.find((l) => l.id === edit?.lessonId);
  const url = edit?.lessonId ? lesson?.url : course?.url;
  useEffect(() => {
    let active = true;
    setFailed(false);
    void listNotes()
      .then((rows) => {
        if (active) setNotes(rows);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  const entries = notes?.flatMap((note) => {
    const owner = courses.find((c) => c.id === note.workspaceId);
    const unit = owner?.lessons.find((l) => l.id === note.lessonId);
    if (
      (filter && filter.id !== note.workspaceId) ||
      !matches([owner?.detail, owner?.title, unit?.title, note.body].join(' '), search)
    )
      return [];
    return [{ note, owner, unit }];
  });

  const starters =
    !search && notes?.length === 0 && paths ? courses.filter((c) => !filter || c === filter) : [];
  const prompt = course && lesson && lesson === course.lessons[0] ? prompts[course.id] : undefined;
  return (
    <main className="page-width directory">
      <div className="directory-title">
        <div>
          <h1>Notebook</h1>
          <p>Keep course notes and lesson questions together on this device.</p>
        </div>
        <div className="notebook-actions">
          {!!entries?.length && (
            <button className="btn" onClick={() => setReview(true)}>
              <Layers3 />
              Review notes
            </button>
          )}
          <button
            className="btn btn-primary"
            onClick={() => {
              setEdit({ workspaceId: filter?.id ?? cseId });
              setAdding(true);
            }}
          >
            <Plus />
            New note
          </button>
        </div>
      </div>
      {!starters.length && (
        <div className="directory-filters">
          <label className="search-field">
            <Search />
            <input
              type="search"
              aria-label="Search notes"
              placeholder="Search your notes"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            className="input"
            aria-label="Filter notes by course"
            value={filter?.id ?? ''}
            onChange={(e) => setParams(e.target.value ? { course: e.target.value } : {})}
          >
            <option value="">All courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      )}
      {failed || error ? (
        <p role="alert">
          Couldn’t open your saved notes and courses.{' '}
          <button
            className="text-link"
            onClick={() => {
              reload();
              setRevision((n) => n + 1);
            }}
          >
            Try again
          </button>
        </p>
      ) : !entries || !paths ? (
        <p className="muted">Opening your notebook…</p>
      ) : starters.length ? (
        <section className="start-notes">
          <h2>Start with a question</h2>
          <p className="muted">Choose a prompt to open a note with a link back to its lesson.</p>
          <div className="course-grid">
            {starters.map((c) => {
              const unit = c.lessons[0];
              return (
                <button
                  key={c.id}
                  className="course-card"
                  onClick={() => {
                    setAdding(false);
                    setEdit({ workspaceId: c.id, lessonId: unit?.id });
                  }}
                >
                  <CourseArt id={c.id} title={c.title} />
                  <span className="course-preview">
                    <small>{c.title}</small>
                    <strong>
                      {(unit && prompts[c.id]) || 'What is one idea I want to explain from memory?'}
                    </strong>
                    <span className="write-note">
                      <NotebookPen />
                      Write a note
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {filter && (
            <button className="text-link" onClick={() => setParams({})}>
              See all courses <ArrowRight />
            </button>
          )}
        </section>
      ) : entries.length ? (
        <div className="notes-grid">
          {entries.map(({ note, owner, unit }) => (
            <button
              key={note.id}
              className="panel note-card"
              onClick={() => {
                setAdding(false);
                setEdit(note);
              }}
            >
              <small>{owner?.title ?? 'Archived course'}</small>
              <strong>{unit?.title ?? (note.lessonId ? 'Archived lesson' : 'Course notes')}</strong>
              <span>{note.body}</span>
              <time dateTime={note.updatedAt}>
                {new Date(note.updatedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </time>
            </button>
          ))}
        </div>
      ) : (
        <div className="empty-state panel">
          <span className="small-icon">
            <NotebookPen />
          </span>
          <h2>
            {search
              ? 'No matching notes'
              : filter
                ? 'No notes for this course yet'
                : 'Your first note'}
          </h2>
          <p>
            {search
              ? 'Try a different keyword or clear the course filter.'
              : 'Use New note or take notes inside a lesson. Each note links back to the place you wrote it.'}
          </p>
          {search || filter ? (
            <button
              className="text-link"
              onClick={() => {
                setSearch('');
                setParams({});
              }}
            >
              Clear filters
            </button>
          ) : (
            <Link className="text-link" to="/">
              Browse courses <ArrowRight />
            </Link>
          )}
        </div>
      )}
      {review && !!entries?.length && (
        <RecallPractice
          cards={entries.map(({ owner, note, unit }) => ({
            course: owner?.title ?? 'Archived course',
            title: unit?.title ?? (note.lessonId ? 'Archived lesson' : 'Course notes'),
            body: note.body,
          }))}
          close={() => setReview(false)}
        />
      )}
      {edit && (
        <Dialog
          title={adding ? 'New note' : (lesson?.title ?? course?.title ?? 'Archived note')}
          onClose={() => setEdit(undefined)}
          className="note-dialog"
        >
          {adding ? (
            <div className="note-fields">
              <label>
                Course
                <select
                  className="input"
                  value={edit.workspaceId}
                  onChange={(e) => setEdit({ workspaceId: e.target.value })}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Where to write
                <select
                  className="input"
                  value={edit.lessonId ?? ''}
                  onChange={(e) => setEdit({ ...edit, lessonId: e.target.value || undefined })}
                >
                  <option value="">Course notes</option>
                  {course?.lessons.map((l) => (
                    <option value={l.id} key={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </label>
              <p className="muted text-sm">
                Each lesson and course has one note. Choosing an existing note opens it for editing.
              </p>
            </div>
          ) : (
            <p className="dialog-info">
              {course?.title ?? 'The original course is no longer available.'}
            </p>
          )}
          {prompt && !adding && <p className="note-prompt">{prompt}</p>}
          <NoteEditor
            key={JSON.stringify([edit.workspaceId, edit.lessonId])}
            workspaceId={edit.workspaceId}
            lessonId={edit.lessonId}
            label="Edit note"
            onSaved={() => setRevision((n) => n + 1)}
          />
          <div className="dialog-actions">
            {url && (
              <Link to={url} className="text-link">
                {lesson ? 'Open lesson' : 'Open course'} <ArrowRight />
              </Link>
            )}
            <button
              className="btn btn-primary"
              onClick={() => {
                setEdit(undefined);
                if (adding) {
                  setSearch('');
                  setParams({ course: edit.workspaceId });
                }
              }}
            >
              Done
            </button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
