import { describe, expect, it } from 'vitest';
import { ARRIVAL_TIME_TIE_TOLERANCE_SECONDS, compareArrivalMeasurements } from './comparisonCalculation';

const measurement = (arrivalSeconds: number | null) => ({ distanceMeters: 10, arrivalSeconds });

describe('arrival comparison', () => {
  it('selects the faster player and calculates the absolute difference', () => {
    const result = compareArrivalMeasurements(measurement(2.4), measurement(2.7));
    expect(result.status).toBe('winner');
    expect(result.winner).toBe('primary');
    expect(result.differenceSeconds).toBeCloseTo(0.3, 10);
  });

  it('recognizes an approximate tie within the configured tolerance', () => {
    const result = compareArrivalMeasurements(measurement(2.4), measurement(2.4 + ARRIVAL_TIME_TIE_TOLERANCE_SECONDS));
    expect(result.status).toBe('tie');
  });

  it('reports insufficient data without failing the valid measurement', () => {
    expect(compareArrivalMeasurements(measurement(2.4), measurement(null)).status).toBe('insufficient');
  });
});
