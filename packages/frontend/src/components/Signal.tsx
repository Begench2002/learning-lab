// A small, scalable line study for the library and course covers.
export function Signal({ variant = 0 }: { variant?: number }) {
  return (
    <svg aria-hidden="true" className="signal" viewBox="0 0 360 120" fill="none" stroke="currentColor">
      {Array.from({ length: 28 }, (_, i) =>
        variant % 2 ? (
          <ellipse
            key={i}
            cx={110 + i * 5}
            cy="60"
            rx="72"
            ry="25"
            transform={`rotate(${i * 4 - 55} ${110 + i * 5} 60)`}
          />
        ) : (
          <path
            key={i}
            d={`M0 ${55 + i} C80 ${55 + i}, 80 ${-85 + 5 * i}, 180 60 S280 ${55 - i * 4}, 360 ${55 - i}`}
          />
        ),
      )}
    </svg>
  );
}
