import { describe, expect, it } from 'vitest';
import { calculateArrivalTime } from './arrivalTimeCalculation';
import { screenCoordinatesToPitchCoordinates, pitchCoordinatesToScreenCoordinates } from './coordinateConversion';
import { calculateDistance } from './distanceCalculation';

describe('calculateDistance', () => {
  it('calculates Euclidean distance in pitch meters', () => {
    expect(calculateDistance({ x: 10, y: 10 }, { x: 13, y: 14 })).toBe(5);
  });
});

describe('coordinate conversion', () => {
  const rect = { left: 50, top: 20, width: 1050, height: 680 };

  it('converts screen coordinates into pitch meters', () => {
    expect(screenCoordinatesToPitchCoordinates({ x: 575, y: 360 }, rect)).toEqual({ x: 52.5, y: 34 });
  });

  it('round-trips pitch coordinates independent of visual size', () => {
    const position = { x: 73.2, y: 19.4 };
    const screen = pitchCoordinatesToScreenCoordinates(position, rect);
    const result = screenCoordinatesToPitchCoordinates(screen, rect);
    expect(result.x).toBeCloseTo(position.x, 10);
    expect(result.y).toBeCloseTo(position.y, 10);
  });

  it('clamps points to the pitch bounds', () => {
    expect(screenCoordinatesToPitchCoordinates({ x: -50, y: 900 }, rect)).toEqual({ x: 0, y: 68 });
  });
});

describe('calculateArrivalTime', () => {
  it('uses acceleration-only timing for a short distance', () => {
    const result = calculateArrivalTime(4, { maxSpeedMps: 8, accelerationMps2: 4 });
    expect(result.valid && result.seconds).toBeCloseTo(Math.sqrt(2), 6);
  });

  it('adds constant-speed travel after maximum speed is reached', () => {
    const result = calculateArrivalTime(20, { maxSpeedMps: 8, accelerationMps2: 4 });
    expect(result.valid && result.seconds).toBeCloseTo(3.5, 6);
  });

  it('falls back to maximum speed when acceleration is unavailable', () => {
    const result = calculateArrivalTime(20, { maxSpeedMps: 8 });
    expect(result.valid && result.seconds).toBeCloseTo(2.5, 6);
    expect(result.method).toBe('constant-speed');
  });

  it('adds reaction time', () => {
    const result = calculateArrivalTime(8, { maxSpeedMps: 8, reactionTimeSeconds: 0.25 });
    expect(result.valid && result.seconds).toBeCloseTo(1.25, 6);
  });

  it.each([0, -1, Number.NaN])('rejects an invalid maximum speed: %s', (maxSpeedMps) => {
    expect(calculateArrivalTime(10, { maxSpeedMps }).valid).toBe(false);
  });

  it('rejects invalid acceleration rather than dividing by zero', () => {
    expect(calculateArrivalTime(10, { maxSpeedMps: 8, accelerationMps2: 0 }).valid).toBe(false);
  });
});
