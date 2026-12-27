import { inkBounds, inkScale } from './inkViewport';
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { DrawingCanvasSpec, DrawingStroke } from '@learning-lab/shared';
import { getDrawing, saveDrawing } from '../storage/db';

type Tool = DrawingStroke['tool'];

export function DrawingCanvas({
  spec,
  workspaceId,
  lessonId,
}: {
  spec: DrawingCanvasSpec;
  workspaceId: string;
  lessonId: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState(() => defaultPenColor());
  const [themeTick, setThemeTick] = useState(0);
  const [width, setWidth] = useState(3);
  const [background, setBackground] = useState(spec.background);
  const [strokes, setStrokes] = useState<DrawingStroke[]>([]);
  const [redo, setRedo] = useState<DrawingStroke[]>([]);
  const current = useRef<DrawingStroke | null>(null);
  const [ready, setReady] = useState(false);
  const [issue, setIssue] = useState<'load' | 'save'>();
  const [reload, setReload] = useState(0);
  const [retry, setRetry] = useState(0);
  const latest = useRef(0);
  const bounds = useMemo(() => inkBounds([...strokes, ...redo]), [strokes, redo]);
  const dirty = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setIssue(undefined);
    setReady(false);
    getDrawing(workspaceId, lessonId, spec.id)
      .then((record) => {
        if (cancelled) return;
        if (record) {
          setStrokes(record.strokes);
          setBackground(record.background);
        }
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setIssue('load');
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId, lessonId, spec.id, reload]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setColor((current) =>
        current === '#1f1b16' || current === '#f3eee6' ? defaultPenColor() : current,
      );
      setThemeTick((value) => value + 1);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    draw();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [strokes, bounds, background, themeTick]);

  useEffect(() => {
    if (!ready || !dirty.current) return;
    dirty.current = false;
    const revision = ++latest.current;
    void saveDrawing({
      id: `${workspaceId}:${lessonId}:${spec.id}`,
      workspaceId,
      lessonId,
      canvasId: spec.id,
      background,
      strokes,
      updatedAt: new Date().toISOString(),
    })
      .then(() => {
        if (latest.current === revision) setIssue(undefined);
      })
      .catch(() => {
        if (latest.current === revision) setIssue('save');
      });
  }, [strokes, background, workspaceId, lessonId, spec.id, ready, retry]);

  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = inkScale(rect, bounds);
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.save();
    ctx.scale(scale, scale);
    paintBackground(ctx, rect.width / scale, rect.height / scale, background);
    ctx.restore();
    const ink = document.createElement('canvas');
    ink.width = canvas.width;
    ink.height = canvas.height;
    const inkCtx = ink.getContext('2d');
    if (!inkCtx) return;
    inkCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    inkCtx.scale(scale, scale);
    for (const stroke of strokes) paintStroke(inkCtx, stroke);
    if (current.current) paintStroke(inkCtx, current.current);
    ctx.drawImage(ink, 0, 0, rect.width, rect.height);
  }

  function pointFromEvent(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = inkScale(rect, bounds);
    return {
      x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)) / scale,
      y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)) / scale,
      pressure: event.pressure || 0.5,
    };
  }

  return (
    <section className="panel p-4 space-y-3">
      <div>
        <p className="muted text-sm uppercase tracking-wide">Drawing & handwriting</p>
        <h3 className="text-xl">{spec.title ?? 'Canvas'}</h3>
        {spec.prompt && <p className="muted">{spec.prompt}</p>}
      </div>
      {issue === 'load' && (
        <p role="alert">
          Couldn’t open this sketch.{' '}
          <button className="text-link" onClick={() => setReload((n) => n + 1)}>
            Try again
          </button>
        </p>
      )}
      {issue === 'save' && (
        <p role="alert">
          Your latest strokes are only on this page.{' '}
          <button
            className="text-link"
            onClick={() => {
              dirty.current = true;
              setRetry((n) => n + 1);
            }}
          >
            Retry save
          </button>
        </p>
      )}
      <fieldset disabled={!ready} className="drawing-tools" aria-label="Drawing tools">
        {(['pen', 'highlighter', 'eraser'] as Tool[]).map((item) => (
          <button
            key={item}
            aria-pressed={tool === item}
            className={`btn ${tool === item ? 'btn-primary' : ''}`}
            onClick={() => setTool(item)}
          >
            {item}
          </button>
        ))}
        <input
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          aria-label="Stroke color"
        />
        <label className="flex items-center gap-2 text-sm">
          Width
          <input
            type="range"
            min={1}
            max={24}
            value={width}
            onChange={(event) => setWidth(Number(event.target.value))}
          />
        </label>
        <select
          className="input w-auto"
          aria-label="Canvas background"
          value={background}
          onChange={(event) => {
            dirty.current = true;
            setBackground(event.target.value as typeof background);
          }}
        >
          <option value="blank">Blank</option>
          <option value="grid">Grid</option>
          <option value="lined">Lined</option>
        </select>
        <button
          className="btn"
          disabled={!strokes.length}
          onClick={() => {
            dirty.current = true;
            setRedo([...redo, strokes[strokes.length - 1]]);
            setStrokes(strokes.slice(0, -1));
          }}
        >
          Undo
        </button>
        <button
          className="btn"
          disabled={!redo.length}
          onClick={() => {
            dirty.current = true;
            setStrokes([...strokes, redo[redo.length - 1]]);
            setRedo(redo.slice(0, -1));
          }}
        >
          Redo
        </button>
        <button
          className="btn"
          disabled={!strokes.length && !redo.length}
          onClick={() => {
            dirty.current = true;
            setStrokes([]);
            setRedo([]);
          }}
        >
          Clear
        </button>
      </fieldset>
      <div className="canvas-wrap">
        <canvas
          ref={canvasRef}
          aria-label={spec.title ?? 'Drawing canvas'}
          className="h-[360px] w-full"
          onPointerDown={(event) => {
            if (!ready || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            current.current = {
              tool,
              color: tool === 'eraser' ? '#000000' : color,
              width: tool === 'highlighter' ? width * 2.4 : width,
              points: [pointFromEvent(event)],
            };
            draw();
          }}
          onPointerMove={(event) => {
            if (!current.current || !event.isPrimary) return;
            current.current.points.push(pointFromEvent(event));
            draw();
          }}
          onPointerCancel={() => {
            current.current = null;
            draw();
          }}
          onPointerUp={(event) => {
            if (!current.current || !event.isPrimary) return;
            dirty.current = true;
            const finished = current.current;
            current.current = null;
            setRedo([]);
            setStrokes((items) => [...items, finished]);
          }}
        />
      </div>
    </section>
  );
}

function defaultPenColor() {
  return document.documentElement.classList.contains('dark') ? '#f3eee6' : '#1f1b16';
}

function paintBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  background: 'blank' | 'grid' | 'lined',
) {
  ctx.fillStyle =
    getComputedStyle(document.documentElement).getPropertyValue('--surface') || '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle =
    getComputedStyle(document.documentElement).getPropertyValue('--strong-line').trim() ||
    '#ccd5e5';
  ctx.lineWidth = 1;
  if (background === 'grid') {
    for (let x = 0; x < width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }
  if (background === 'lined') {
    for (let y = 32; y < height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }
}

function paintStroke(ctx: CanvasRenderingContext2D, stroke: DrawingStroke) {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke.width;
  const ink =
    stroke.color === '#1f1b16' || stroke.color === '#f3eee6' ? defaultPenColor() : stroke.color;
  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
  } else if (stroke.tool === 'highlighter') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = ink;
  } else {
    ctx.strokeStyle = ink;
  }
  ctx.beginPath();
  ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
  if (stroke.points.length === 1) ctx.lineTo(stroke.points[0].x + 0.01, stroke.points[0].y);
  for (const point of stroke.points.slice(1)) {
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  ctx.restore();
}
