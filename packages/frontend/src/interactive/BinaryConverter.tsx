import { PracticeContext, binaryFeedback, type PracticeAction } from './practice';
import { useContext, useEffect, useMemo, useState } from 'react';
import type { BinaryConverterSpec } from '@learning-lab/shared';

function toBits(value: number, width: number): number[] {
  const mask = (1 << width) - 1;
  const unsigned = value & mask;
  return Array.from({ length: width }, (_, index) => (unsigned >> (width - 1 - index)) & 1);
}

function bitsToUnsigned(bits: number[]): number {
  return bits.reduce((sum, bit) => (sum << 1) | bit, 0);
}

export function BinaryConverter({
  spec,
  onActivity,
}: {
  spec: BinaryConverterSpec;
  onActivity?: (detail: string) => void;
}) {
  const width = spec.bitWidth;
  const [bits, setBits] = useState(() => toBits(spec.initialValue ?? 0, width));
  const unsigned = useMemo(() => bitsToUnsigned(bits), [bits]);
  const signed = unsigned >= 1 << (width - 1) ? unsigned - (1 << width) : unsigned;
  const hex = unsigned
    .toString(16)
    .toUpperCase()
    .padStart(width / 4, '0');

  const [mode, setMode] = useState<'Explore' | 'Practice' | 'Test'>('Explore');
  const [round, setRound] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [hinted, setHinted] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [solved, setSolved] = useState(false);
  const register = useContext(PracticeContext);
  const targets = width === 4 ? [5, 9, 13, 15] : [5, 45, 53, 173, 255];
  const target = targets[round] ?? 1 + ((round * 37 + 13) % (2 ** width - 1));

  function start(next: typeof mode, index: number) {
    setMode(next);
    setRound(index);
    setAttempts(0);
    setHinted(false);
    setSolved(false);
    setFeedback('');
    setBits(toBits(next === 'Explore' ? (spec.initialValue ?? 0) : 0, width));
  }

  function respond(action: PracticeAction) {
    if (mode === 'Explore') return 'Select Practice or Test in the binary lab to start a challenge.';
    if (action === 'hint' && mode === 'Test')
      return 'Hints are disabled in Test. Switch to Practice for help.';
    if (solved) return 'Solved! Select Next challenge to keep going.';
    if (action === 'check') {
      setAttempts((n) => n + 1);
      setSolved(unsigned === target);
    } else {
      setHinted(true);
    }
    const message =
      mode === 'Test' && unsigned !== target
        ? 'Not quite. Try again.'
        : binaryFeedback(unsigned, target, action === 'hint');
    setFeedback(message);
    return message;
  }

  useEffect(() => {
    register?.(respond);
    onActivity?.(
      JSON.stringify({
        mode,
        bits: bits.join(''),
        value: unsigned,
        target: mode === 'Explore' ? undefined : target,
        attempts,
        hinted,
        solved,
      }),
    );
  }, [bits, mode, target, attempts, hinted, solved, register, onActivity]);

  return (
    <section className="instrument">
      <div className="instrument-top">
        <h3 className="text-xl">{spec.title ?? 'Binary converter'}</h3>
        <div className="modes">
          {(['Explore', 'Practice', 'Test'] as const).map((item) => (
            <button
              key={item}
              className={mode === item ? 'btn btn-primary' : 'btn'}
              aria-pressed={mode === item}
              onClick={() => start(item, 0)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {mode !== 'Explore' && (
        <div className="rounded-xl p-3" style={{ background: 'var(--accent-soft)' }}>
          <strong>Build {target} in binary</strong>
          <p className="text-sm">
            Challenge {round + 1} · {attempts} checks {hinted && '· Assisted'}
          </p>
        </div>
      )}
      {mode === 'Explore' && <p className="muted">Flip a switch to add or remove its value.</p>}
      <div className="chassis">
        <div
          className="bank"
          style={{ gridTemplateColumns: `repeat(${Math.min(width, 8)}, minmax(0, 1fr))` }}
        >
          {bits.map((bit, index) => {
            const weight = 1 << (width - 1 - index);
            return (
              <button
                key={index}
                className={`bit ${bit ? 'on' : ''}`}
                aria-pressed={Boolean(bit)}
                onClick={() => {
                  setFeedback('');
                  setSolved(false);
                  setBits((current) =>
                    current.map((value, bitIndex) => (bitIndex === index ? (value ? 0 : 1) : value)),
                  );
                }}
                aria-label={`Toggle bit with weight ${weight}`}
              >
                <span className="weight">{weight}</span>
                <span className="led" />
                <span className="rocker">
                  <span>{bit}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {(mode !== 'Test' || solved) && (
        <div className="readout" aria-live="polite" aria-atomic="true">
          <span>Current value</span>
          <strong key={unsigned}>{unsigned}</strong>
          <span>{bits.flatMap((bit, i) => (bit ? [2 ** (width - i - 1)] : [])).join(' + ') || '0'}</span>
        </div>
      )}
      {mode !== 'Explore' && (
        <>
          <div className="flex flex-wrap gap-2">
            {solved ? (
              <button className="btn btn-primary" onClick={() => start(mode, round + 1)}>
                Next challenge →
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => respond('check')}>
                Check bits
              </button>
            )}
            {!solved && mode === 'Practice' && (
              <button className="btn" onClick={() => respond('hint')}>
                Show hint
              </button>
            )}
          </div>
          <p role="status">{feedback}</p>
        </>
      )}
      {(mode !== 'Test' || solved) && (
        <>
          <div className="conversion">
            <Stat label="Unsigned" value={String(unsigned)} />
            <Stat label="Hexadecimal" value={`0x${hex}`} />
            {spec.showTwosComplement !== false && <Stat label="Two’s complement" value={String(signed)} />}
          </div>
          <details>
            <summary className="muted text-sm mb-2 cursor-pointer">
              {spec.showTwosComplement !== false ? 'Signed bit weights' : 'Unsigned bit weights'}
            </summary>
            <ul className="space-y-1 text-sm">
              {bits.map((bit, index) => {
                const place = width - 1 - index;
                const unsignedWeight = 1 << place;
                const signedWeight =
                  spec.showTwosComplement !== false && place === width - 1 ? -unsignedWeight : unsignedWeight;
                return (
                  <li key={index}>
                    bit {place}: {bit} × {signedWeight} = {bit * signedWeight}
                    {place === width - 1 && spec.showTwosComplement !== false
                      ? ' (sign bit in two’s complement)'
                      : ''}
                  </li>
                );
              })}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded-2xl border p-3"
      style={{ borderColor: 'var(--line)', background: 'var(--bg-elevated)' }}
    >
      <div className="muted text-xs uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
