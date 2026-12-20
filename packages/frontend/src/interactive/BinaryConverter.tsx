import { useMemo, useState } from 'react';
import type { BinaryConverterSpec } from '@learning-lab/shared';

function toBits(value: number, width: number): number[] {
  const mask = (1 << width) - 1;
  const unsigned = value & mask;
  return Array.from({ length: width }, (_, index) => (unsigned >> (width - 1 - index)) & 1);
}

function bitsToUnsigned(bits: number[]): number {
  return bits.reduce((sum, bit) => (sum << 1) | bit, 0);
}

export function BinaryConverter({ spec }: { spec: BinaryConverterSpec }) {
  const width = spec.bitWidth;
  const [bits, setBits] = useState(() => toBits(spec.initialValue ?? 0, width));
  const unsigned = useMemo(() => bitsToUnsigned(bits), [bits]);
  const signed = unsigned >= 1 << (width - 1) ? unsigned - (1 << width) : unsigned;
  const hex = unsigned.toString(16).toUpperCase().padStart(width / 4, '0');

  return (
    <section className="panel p-4 space-y-4">
      <div>
        <p className="muted text-sm uppercase tracking-wide">Interactive</p>
        <h3 className="text-xl">{spec.title ?? 'Binary converter'}</h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {bits.map((bit, index) => {
          const weight = 1 << (width - 1 - index);
          return (
            <button
              key={index}
              className={`bit ${bit ? 'on' : ''}`}
              onClick={() =>
                setBits((current) => current.map((value, bitIndex) => (bitIndex === index ? (value ? 0 : 1) : value)))
              }
              aria-label={`Toggle bit with weight ${weight}`}
            >
              <div>{bit}</div>
              <div className="text-[10px] font-medium opacity-80">{weight}</div>
            </button>
          );
        })}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Unsigned" value={String(unsigned)} />
        <Stat label="Hexadecimal" value={`0x${hex}`} />
        {spec.showTwosComplement !== false && <Stat label="Two’s complement" value={String(signed)} />}
      </div>
      <div>
        <p className="muted text-sm mb-2">Bit-weight breakdown</p>
        <ul className="space-y-1 text-sm">
          {bits.map((bit, index) => {
            const place = width - 1 - index;
            const unsignedWeight = 1 << place;
            const signedWeight =
              spec.showTwosComplement !== false && place === width - 1 ? -unsignedWeight : unsignedWeight;
            return (
              <li key={index}>
                bit {place}: {bit} × {signedWeight} = {bit * signedWeight}
                {place === width - 1 && spec.showTwosComplement !== false ? ' (sign bit in two’s complement)' : ''}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--line)', background: 'var(--bg-elevated)' }}>
      <div className="muted text-xs uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
