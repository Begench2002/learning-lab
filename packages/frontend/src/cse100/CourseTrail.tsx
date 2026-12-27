import { useEffect } from 'react';
import { rememberLesson } from '../lib/recent';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { ReadingButton } from './StudyResources';
import { NoteButton } from '../components/NoteEditor';
import { cseActivities, cseId, sectionFor } from './course';

export function CourseTrail({
  id,
  area,
  progress,
}: {
  id: string;
  area: string;
  progress?: string;
}) {
  const section = sectionFor();
  const activity = cseActivities.find((a) => a.id === id);
  useEffect(() => {
    if (activity) rememberLesson(cseId, activity.id);
  }, [activity]);
  return (
    <div className="course-trail">
      <Link className="back-link" to="/cse100">
        <ArrowLeft />
        CSE {section.number}
      </Link>
      <ChevronRight />
      <span>{area}</span>
      {progress && <small>{progress}</small>}
      {activity && <ReadingButton id={id} section={section} />}
      {activity && <NoteButton key={id} workspaceId={cseId} lessonId={id} title={activity.title} />}
    </div>
  );
}
