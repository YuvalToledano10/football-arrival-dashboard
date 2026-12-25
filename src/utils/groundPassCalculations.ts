const ANCHOR_POINTS: [number, number][] = [
  [0, 0.0],
  [5, 0.52],
  [10, 0.98],
  [15, 1.38],
  [20, 1.75],
  [25, 2.15],
  [30, 2.60],
];

export function calculateGroundPassTime(distanceMeters: number): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) return 0;

  const last = ANCHOR_POINTS[ANCHOR_POINTS.length - 1];
  if (distanceMeters >= last[0]) {
    const [x1, y1] = ANCHOR_POINTS[ANCHOR_POINTS.length - 2];
    const [x2, y2] = last;
    const slope = (y2 - y1) / (x2 - x1);
    return y2 + slope * (distanceMeters - x2);
  }

  for (let i = 0; i < ANCHOR_POINTS.length - 1; i += 1) {
    const [x1, y1] = ANCHOR_POINTS[i];
    const [x2, y2] = ANCHOR_POINTS[i + 1];
    if (distanceMeters >= x1 && distanceMeters <= x2) {
      const slope = (y2 - y1) / (x2 - x1);
      return y1 + slope * (distanceMeters - x1);
    }
  }

  return 0;
}
