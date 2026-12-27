import { useMemo, useState } from 'react';
import type { MathGraphSpec } from '@learning-lab/shared';
import { MathBlock } from '../components/RichText';

function evaluate(
  expression: MathGraphSpec['expression'],
  x: number,
  params: Record<string, number>,
): number {
  switch (expression) {
    case 'amdahl': {
      const p = params.p ?? 0.75;
      return 1 / (1 - p + p / x);
    }
    case 'linear':
      return (params.m ?? 1) * x + (params.b ?? 0);
    case 'quadratic':
      return (params.a ?? 1) * x * x + (params.b ?? 0) * x + (params.c ?? 0);
    case 'sine':
      return (params.a ?? 1) * Math.sin((params.k ?? 1) * x);
    case 'exponential':
      return (params.a ?? 1) * Math.exp((params.k ?? 0.1) * x);
    default:
      return x;
  }
}

export function MathGraph({ spec }: { spec: MathGraphSpec }) {
  const [params, setParams] = useState<Record<string, number>>(() =>
    Object.fromEntries(spec.parameters.map((parameter) => [parameter.key, parameter.default])),
  );

  const points = useMemo(() => {
    const samples = 80;
    const values: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= samples; i += 1) {
      const x = spec.xMin + ((spec.xMax - spec.xMin) * i) / samples;
      values.push({ x, y: evaluate(spec.expression, x, params) });
    }
    return values;
  }, [params, spec]);

  const yMin = Math.min(...points.map((point) => point.y));
  const yMax = Math.max(...points.map((point) => point.y));
  const width = 560;
  const height = 280;
  const padLeft = 78;
  const padRight = 28;
  const padTop = 24;
  const padBottom = 42;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const path = points
    .map((point, index) => {
      const x = padLeft + ((point.x - spec.xMin) / (spec.xMax - spec.xMin)) * plotWidth;
      const y = height - padBottom - ((point.y - yMin) / (yMax - yMin || 1)) * plotHeight;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');

  const liveLatex = spec.equationLatex.replace(/p/g, (params.p ?? 0).toFixed(2));

  return (
    <section className="panel p-4 space-y-4">
      <div>
        <p className="muted text-sm uppercase tracking-wide">Interactive graph</p>
        <h3 className="text-xl">{spec.title ?? 'Adjustable graph'}</h3>
      </div>
      <MathBlock latex={liveLatex} />
      <svg
        role="img"
        aria-label={`${spec.title ?? 'Graph'}. ${spec.xLabel} ranges from ${spec.xMin} to ${spec.xMax}. ${spec.yLabel} ranges from ${yMin.toFixed(2)} to ${yMax.toFixed(2)}. At the first and last points, ${spec.yLabel} is ${points[0].y.toFixed(2)} and ${points.at(-1)!.y.toFixed(2)}.`}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full rounded-2xl"
        style={{ background: 'var(--bg-elevated)' }}
      >
        <line
          x1={padLeft}
          y1={height - padBottom}
          x2={width - padRight}
          y2={height - padBottom}
          stroke="var(--muted)"
        />
        <line x1={padLeft} y1={padTop} x2={padLeft} y2={height - padBottom} stroke="var(--muted)" />
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="3" />
        {[0, 0.5, 1].map((tick) => {
          const xValue = spec.xMin + (spec.xMax - spec.xMin) * tick;
          const yValue = yMin + (yMax - yMin) * tick;
          const x = padLeft + tick * plotWidth;
          const y = height - padBottom - tick * plotHeight;
          return (
            <g key={tick}>
              <text
                x={x}
                y={height - padBottom + 16}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="11"
              >
                {xValue.toFixed(0)}
              </text>
              <text x={padLeft - 10} y={y + 4} textAnchor="end" fill="var(--muted)" fontSize="11">
                {yValue.toFixed(1)}
              </text>
            </g>
          );
        })}
        <text
          x={padLeft + plotWidth / 2}
          y={height - 10}
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="12"
        >
          {spec.xLabel}
        </text>
        <text
          x={18}
          y={padTop + plotHeight / 2}
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="12"
          transform={`rotate(-90 18 ${padTop + plotHeight / 2})`}
        >
          {spec.yLabel}
        </text>
      </svg>
      <div className="space-y-3">
        {spec.parameters.map((parameter) => (
          <label key={parameter.key} className="block">
            <div className="flex justify-between text-sm mb-1">
              <span>{parameter.label}</span>
              <span className="muted">{params[parameter.key]?.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={parameter.min}
              max={parameter.max}
              step={parameter.step}
              value={params[parameter.key]}
              onChange={(event) =>
                setParams((current) => ({
                  ...current,
                  [parameter.key]: Number(event.target.value),
                }))
              }
              className="w-full"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
