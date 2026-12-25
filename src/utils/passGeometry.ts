import { calculateGroundPassTime } from './groundPassCalculations';

export interface Point {
  x: number;
  y: number;
}

export function calculateDistance(p1: Point, p2: Point): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

export function estimatePassBetweenPoints(from: Point, to: Point): {
  distanceMeters: number;
  passTimeSeconds: number;
  averageSpeedMps: number;
  averageSpeedKmh: number;
} {
  const distanceMeters = calculateDistance(from, to);
  const passTimeSeconds = calculateGroundPassTime(distanceMeters);
  const averageSpeedMps = passTimeSeconds > 0 ? distanceMeters / passTimeSeconds : 0;
  const averageSpeedKmh = averageSpeedMps * 3.6;

  return { distanceMeters, passTimeSeconds, averageSpeedMps, averageSpeedKmh };
}
