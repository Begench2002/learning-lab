import { useState } from 'react';
import { Download, LibraryBig } from 'lucide-react';
import type { Workspace, UploadedMaterial } from '@learning-lab/shared';
import { getOriginal } from '../storage/db';
import { SourceLink } from './CourseLayout';

function Original({ id, upload }: { id: string; upload: UploadedMaterial }) {
  const [error, setError] = useState('');
  async function download() {
    setError('');
    try {
      const file = await getOriginal(id, upload);
      if (!file) {
        setError('The original is unavailable in this browser.');
        return;
      }
      const link = document.createElement('a');
      const url = URL.createObjectURL(file);
      link.href = url;
      link.download = upload.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Couldn’t open this file. Try downloading again.');
    }
  }
  return (
    <div>
      <button className="source-link" onClick={() => void download()}>
        {upload.name}
        <Download />
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function CourseMaterials({ workspace: w }: { workspace: Workspace }) {
  return (
    <section className="course-materials">
      <h2>
        <LibraryBig />
        Course materials
      </h2>
      {w.uploads.map((file) => (
        <Original key={file.id} id={w.id} upload={file} />
      ))}
      {w.links.map((link) => (
        <SourceLink key={link.id} url={link.url}>
          {link.title || link.url}
        </SourceLink>
      ))}
      {!w.links.length && !w.uploads.length && !w.sources.length && (
        <p>No materials are attached to this course.</p>
      )}
      {!!w.sources.length && (
        <details className="course-references">
          <summary>Research sources ({w.sources.length})</summary>
          <ol>
            {w.sources.map((source, index) => (
              <li key={source.id}>
                <SourceLink url={source.url}>
                  {index + 1}. {source.title}
                </SourceLink>
                {source.snippet && <p>{source.snippet}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
      {!!w.generationNotes?.length && (
        <details className="course-references">
          <summary>How this course was made</summary>
          {w.generationNotes.map((note, i) => (
            <p key={i}>{note}</p>
          ))}
        </details>
      )}
    </section>
  );
}
