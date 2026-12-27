export function Sunrise() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 54" fill="none" stroke="currentColor" strokeWidth="1.5">
      {Array.from({ length: 27 }, (_, i) => (
        <path
          key={i}
          d={i % 2 ? 'M52 42H73' : 'M52 42H78'}
          transform={`rotate(${(-180 * i) / 26} 40 42)`}
        />
      ))}
      <path d="M0 42H80 M16 48H64 M30 53H50" />
    </svg>
  );
}

export function Arrow() {
  return (
    <svg
      aria-hidden="true"
      className="arrow"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M4 12H20M13 5l7 7-7 7" />
    </svg>
  );
}

export function LessonArt({ subject }: { subject: 'bits' | 'vowels' | 'tree' }) {
  if (subject === 'vowels') {
    return (
      <span className="deva" lang="sa">
        अ आ
      </span>
    );
  }
  if (subject === 'tree') {
    return (
      <svg viewBox="0 0 100 84" fill="var(--bg)" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 68 33 43 51 16 76 42 91 68M33 43 54 68" fill="none" />
        <circle cx="51" cy="16" r="12" fill="currentColor" />
        <circle cx="33" cy="43" r="10" />
        <circle cx="76" cy="42" r="10" />
        <circle cx="12" cy="68" r="8" />
        <circle cx="54" cy="68" r="8" />
        <circle cx="91" cy="68" r="8" />
        <text x="51" y="21" textAnchor="middle" stroke="none" fontFamily="monospace" fontSize="14">
          8
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 70" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
      {[1, 1, 0, 1].map((bit, i) => (
        <g key={i} transform={`translate(${3 + i * 22} ${18 + (i % 3) * 6})`}>
          <path d="M0 0 7 -6H26V25L19 31H0Z" fill="var(--accent-soft)" />
          <path d="M0 0H19V31H0Z" fill={bit ? 'currentColor' : 'var(--bg)'} />
          <path d="M19 0 26 -6" />
          <text
            x="9.5"
            y="20"
            textAnchor="middle"
            stroke="none"
            fill={bit ? 'var(--bg)' : 'currentColor'}
            fontFamily="monospace"
            fontSize="14"
          >
            {bit}
          </text>
        </g>
      ))}
    </svg>
  );
}
