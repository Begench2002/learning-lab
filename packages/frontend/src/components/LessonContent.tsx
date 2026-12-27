import { useEffect, useRef, useState } from 'react';
import { safeParseInteractiveSpec, type Lesson, type Workspace } from '@learning-lab/shared';
import { useSearchParams } from 'react-router-dom';
import { renderInteractive } from '../interactive/registry';
import { MathBlock, RichText } from './RichText';

export function LessonContent({
  workspace,
  lesson,
  onActivity,
  onExplainSelection,
}: {
  workspace: Workspace;
  lesson: Lesson;
  onActivity?: (detail: string) => void;
  onExplainSelection?: (text: string) => void;
}) {
  const article = useRef<HTMLElement>(null);
  const [params] = useSearchParams();
  const activityId = params.get('activity');
  const [excerpt, setExcerpt] = useState('');
  useEffect(() => {
    function selectionChanged() {
      const selection = window.getSelection();
      const inside =
        selection &&
        !selection.isCollapsed &&
        article.current?.contains(selection.anchorNode) &&
        article.current.contains(selection.focusNode);
      setExcerpt(inside ? selection.toString().trim() : '');
    }
    document.addEventListener('selectionchange', selectionChanged);
    return () => document.removeEventListener('selectionchange', selectionChanged);
  }, []);

  // Keep a deep-linked exercise in its original lesson and mount it only once.
  const lab =
    lesson.blocks.find(
      (block) =>
        block.type === 'interactive' &&
        block.componentId === activityId &&
        safeParseInteractiveSpec(workspace.interactives[block.componentId]).success,
    ) ??
    lesson.blocks.find(
      (block) =>
        block.type === 'interactive' &&
        ['binary-converter', 'flashcards'].includes(
          safeParseInteractiveSpec(workspace.interactives[block.componentId]).data?.type ?? '',
        ),
    );
  return (
    <article className="space-y-4" ref={article}>
      {excerpt && onExplainSelection && (
        <button
          className="btn btn-primary explain-excerpt"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onExplainSelection(excerpt);
            setExcerpt('');
            window.getSelection()?.removeAllRanges();
          }}
        >
          Explain selection
        </button>
      )}
      <div>
        <p className="eyebrow">Lesson · {lesson.estimatedMinutes} min</p>
        <h1 className="text-4xl">{lesson.title}</h1>
        <p className="muted mt-2">{lesson.summary}</p>
      </div>
      {lab?.type === 'interactive' && (
        <div className="main-activity" key={lab.componentId}>
          {renderInteractive(workspace.interactives[lab.componentId], {
            workspaceId: workspace.id,
            lessonId: lesson.id,
            onActivity,
          })}
        </div>
      )}
      {lesson.objectives.length > 0 && (
        <div className="learning-objectives">
          <strong>Learning objectives</strong>
          <ul className="mt-2 list-disc pl-5">
            {lesson.objectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
        </div>
      )}
      {lesson.blocks.map((block, index) => {
        if (block === lab) return null;
        if (block.type === 'heading') {
          const Tag = block.level === 2 ? 'h2' : 'h3';
          return (
            <Tag key={index} className={block.level === 2 ? 'text-2xl' : 'text-xl'}>
              {block.text}
            </Tag>
          );
        }
        if (block.type === 'paragraph') {
          return (
            <p key={index} className="leading-7">
              <RichText text={block.text} />
            </p>
          );
        }
        if (block.type === 'math') return <MathBlock key={index} latex={block.latex} />;
        if (block.type === 'list') {
          const List = block.ordered ? 'ol' : 'ul';
          return (
            <List
              key={index}
              className={`${block.ordered ? 'list-decimal' : 'list-disc'} space-y-1 pl-5`}
            >
              {block.items.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </List>
          );
        }
        if (block.type === 'callout') {
          return (
            <div
              key={index}
              className="rounded-2xl border p-4"
              style={{ borderColor: 'var(--line)', background: 'var(--bg-elevated)' }}
            >
              {block.title && <strong>{block.title}</strong>}
              <p className="mt-1">
                <RichText text={block.text} />
              </p>
            </div>
          );
        }
        if (block.type === 'quote') {
          const source = workspace.sources.find((item) => item.id === block.sourceId);
          return (
            <blockquote
              key={index}
              className="border-l-4 pl-4 italic"
              style={{ borderColor: 'var(--accent)' }}
            >
              {block.text}
              {source && (
                <footer className="muted mt-2 not-italic text-sm">
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.title}
                  </a>
                </footer>
              )}
            </blockquote>
          );
        }
        if (block.type === 'interactive') {
          return (
            <div key={index}>
              {renderInteractive(workspace.interactives[block.componentId], {
                workspaceId: workspace.id,
                lessonId: lesson.id,
                onActivity,
              })}
            </div>
          );
        }
        if (block.type === 'citations') {
          return (
            <div key={index} className="text-sm">
              <strong>Citations</strong>
              <ul className="mt-1 space-y-1">
                {block.sourceIds.map((sourceId) => {
                  const source = workspace.sources.find((item) => item.id === sourceId);
                  if (!source) return null;
                  return (
                    <li key={sourceId}>
                      <a href={source.url} target="_blank" rel="noreferrer">
                        {source.title}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        }
        return null;
      })}
    </article>
  );
}
