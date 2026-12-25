import type { Position } from '../types/football';

const STATIONARY_METERS = 0.05;

const distanceBetween = (a: Position, b: Position) => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * Position along a path at `elapsedSeconds`. `points[0]` is where the path starts and
 * `points[i + 1]` is reached after segment `i`, which lasts `durations[i]` seconds.
 *
 * Every player is sampled against the same durations, so everyone moves at the same
 * time and arrives together. A cubic Hermite curve carries speed through the waypoints
 * (no stop at every step), while the player eases to rest at the very start, at the
 * very end, and around any segment where they stay in place.
 */
export function sampleTimeline(points: Position[], durations: number[], elapsedSeconds: number): Position {
  const segments = durations.length;
  if (segments === 0 || points.length < 2) return points[0] ?? { x: 0, y: 0 };

  const total = durations.reduce((sum, duration) => sum + duration, 0);
  const time = Math.min(Math.max(elapsedSeconds, 0), total);

  let index = 0;
  let segmentStart = 0;
  while (index < segments - 1 && time >= segmentStart + durations[index]) {
    segmentStart += durations[index];
    index += 1;
  }

  const from = points[index];
  const to = points[index + 1];
  if (distanceBetween(from, to) < STATIONARY_METERS) return from;

  const duration = durations[index];
  const u = duration > 0 ? (time - segmentStart) / duration : 1;

  const velocityAt = (k: number): Position => {
    if (k <= 0 || k >= segments) return { x: 0, y: 0 };
    const before = points[k - 1];
    const here = points[k];
    const after = points[k + 1];
    if (distanceBetween(before, here) < STATIONARY_METERS || distanceBetween(here, after) < STATIONARY_METERS) {
      return { x: 0, y: 0 };
    }
    const span = durations[k - 1] + durations[k];
    return { x: (after.x - before.x) / span, y: (after.y - before.y) / span };
  };

  const v0 = velocityAt(index);
  const v1 = velocityAt(index + 1);
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return {
    x: h00 * from.x + h10 * v0.x * duration + h01 * to.x + h11 * v1.x * duration,
    y: h00 * from.y + h10 * v0.y * duration + h01 * to.y + h11 * v1.y * duration,
  };
}
