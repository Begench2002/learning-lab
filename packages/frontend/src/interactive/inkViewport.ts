import type { DrawingStroke } from '@learning-lab/shared';

// Older sketches contain absolute coordinates with no record of the original viewport.
// Fit the ink itself without mutating its points or changing the drawing format.
export function inkBounds(strokes: DrawingStroke[]) {
  let width = 1;
  let height = 1;
  for (const stroke of strokes) {
    for (const { x, y } of stroke.points) {
      width = Math.max(width, x + stroke.width / 2);
      height = Math.max(height, y + stroke.width / 2);
    }
  }
  return { width, height };
}

export function inkScale(view: { width: number; height: number }, bounds: ReturnType<typeof inkBounds>) {
  if (!view.width || !view.height) return 1;
  return Math.min(1, view.width / bounds.width, view.height / bounds.height);
}
