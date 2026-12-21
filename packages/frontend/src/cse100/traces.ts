export const keys = [1, 2, 3, 4, 5, 6, 7];

// One entry per key inspected. Both algorithms search the same sorted data.
export function binaryPath(target: number, size: number) {
  const path: number[] = [];
  let lo = 1,
    hi = size;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    path.push(mid);
    if (mid === target) break;
    if (target < mid) hi = mid - 1;
    else lo = mid + 1;
  }
  return path;
}

export function traces(lab: number, target: number) {
  const scan = Array.from({ length: target }, (_, i) => i + 1);
  const halves = binaryPath(target, lab === 0 ? 15 : 7);
  if (lab === 1) return [[target], scan];
  return lab === 0 ? [scan, halves] : [halves, scan];
}
