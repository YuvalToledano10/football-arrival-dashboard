import type { Position } from '../types/football';

export function calculateDistance(from: Position, to: Position): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}
