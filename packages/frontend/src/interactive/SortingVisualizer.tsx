import { useEffect, useMemo, useState } from 'react';
import type { SortingVisualizerSpec } from '@learning-lab/shared';
import { framesFor, shuffled } from './sorting';

const PRESETS: Record<string, number[]> = {
  sample: [7, 3, 9, 2, 6, 1, 8, 4],
  nearly: [1, 2, 3, 5, 4, 6, 7, 8],
  reverse: [8, 7, 6, 5, 4, 3, 2, 1],
};

export function SortingVisualizer({ spec }: { spec: SortingVisualizerSpec }) {
  const [algorithm, setAlgorithm] = useState(spec.algorithm);
  const [values, setValues] = useState(spec.initialArray ?? PRESETS.sample);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(450);
  const frames = useMemo(() => framesFor(algorithm, values), [algorithm, values]);
  const frame = frames[Math.min(index, frames.length - 1)];
  const max = Math.max(...frame.array, 1);

  useEffect(() => {
    if (!playing) return;
    if (index >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex((current) => current + 1), speed);
    return () => window.clearTimeout(timer);
  }, [playing, index, frames.length, speed]);

  function reset(next = values) {
    setValues(next);
    setIndex(0);
    setPlaying(false);
  }

  return (
    <section className="panel p-4 space-y-4">
      <div>
        <p className="muted text-sm uppercase tracking-wide">Sorting visualizer</p>
        <h3 className="text-xl">{spec.title ?? 'Step-by-step sort'}</h3>
      </div>
      <div className="flex h-48 items-end gap-2">
        {frame.array.map((value, barIndex) => {
          const comparing = frame.comparing.includes(barIndex);
          const sorted = frame.sorted.includes(barIndex);
          return (
            <div key={`${barIndex}-${value}`} className="flex h-full flex-1 flex-col justify-end">
              <div
                className={`bar ${comparing ? (frame.swapped ? 'swap' : 'compare') : ''} ${sorted ? 'sorted' : ''}`}
                style={{ height: `${(value / max) * 100}%` }}
                title={String(value)}
              />
              <div className="muted mt-1 text-center text-xs">{value}</div>
            </div>
          );
        })}
      </div>
      <div className="muted flex flex-wrap gap-3 text-xs">
        <span>Gold: comparing</span>
        <span>Red: swap or write</span>
        <span>Green: settled</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => setPlaying((value) => !value)}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button className="btn" onClick={() => setIndex((current) => Math.min(current + 1, frames.length - 1))}>
          Step
        </button>
        <button className="btn" onClick={() => reset()}>
          Reset
        </button>
        <button className="btn" onClick={() => reset(shuffled(values))}>
          Shuffle
        </button>
        <select className="input w-auto" value={algorithm} onChange={(event) => { setAlgorithm(event.target.value as typeof algorithm); setIndex(0); }}>
          <option value="bubble">Bubble</option>
          <option value="insertion">Insertion</option>
          <option value="selection">Selection</option>
          <option value="merge">Merge</option>
        </select>
        <select
          className="input w-auto"
          onChange={(event) => reset(PRESETS[event.target.value] ?? values)}
          defaultValue="sample"
        >
          <option value="sample">Sample array</option>
          <option value="nearly">Nearly sorted</option>
          <option value="reverse">Reverse</option>
        </select>
      </div>
      <label className="block text-sm">
        Speed
        <input
          type="range"
          min={80}
          max={900}
          step={20}
          value={980 - speed}
          onChange={(event) => setSpeed(980 - Number(event.target.value))}
          className="w-full"
        />
      </label>
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div>Step {index + 1} / {frames.length}</div>
        <div>Comparisons: {frame.comparisons}</div>
        <div>Swaps / writes: {frame.swaps}</div>
      </div>
    </section>
  );
}
