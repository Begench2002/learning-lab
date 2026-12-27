import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, NotebookPen } from 'lucide-react';
import { CourseArt } from './CourseArt';

export function CourseBanner({
  id,
  title,
  category,
  context,
  next,
  actions,
}: {
  id: string;
  title: string;
  category: ReactNode;
  context: ReactNode;
  next?: { url: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <>
      <div className="course-top">
        <Link to="/" className="back-link">
          <ArrowLeft />
          Library
        </Link>
        <Link className="text-link" to={'/notebook?course=' + encodeURIComponent(id)}>
          <NotebookPen />
          Course notes
        </Link>
      </div>
      <header className="course-banner panel">
        <div className="banner-body">
          <div className="banner-category">{category}</div>
          <h1>{title}</h1>
          <div className="banner-context">{context}</div>
          <div className="banner-buttons">
            {next && (
              <Link className="btn btn-primary" to={next.url}>
                {next.label}
                <ArrowRight />
              </Link>
            )}
            {actions}
          </div>
        </div>
        <CourseArt id={id} title={title} />
      </header>
    </>
  );
}

export function SourceLink({ url, children }: { url: string; children: ReactNode }) {
  return /^https?:\/\//i.test(url) ? (
    <a className="source-link" href={url} target="_blank" rel="noreferrer">
      {children}
      <ExternalLink />
    </a>
  ) : (
    <span>{children}</span>
  );
}
