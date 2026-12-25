import { describe, expect, it } from 'vitest';
import type { PerformanceProfileMap } from '../hooks/usePlayerPerformanceProfiles';
import type { Player } from '../types/football';
import { calculateComparisonRanking } from './comparisonRanking';

const makePlayer = (id: string, x: number): Player => ({ id, name: id, shirtNumber: 1, teamId: 'home', position: { x, y: 0 }, performanceProfileId: id });
const success = (playerId: string, maxSpeedMps: number) => ({ status: 'success' as const, data: { playerId, maxSpeedMps } });

describe('multi-player comparison ranking', () => {
  it('sorts valid results, ranks them, calculates leader gaps, and places missing data last', () => {
    const players = [makePlayer('slow', 20), makePlayer('fast', 10), makePlayer('missing', 5)];
    const profiles: PerformanceProfileMap = { slow: success('slow', 5), fast: success('fast', 5), missing: { status: 'error', data: null, message: 'missing' } };
    const results = calculateComparisonRanking(players, { x: 0, y: 0 }, profiles);
    expect(results.map((result) => result.playerId)).toEqual(['fast', 'slow', 'missing']);
    expect(results[0].rank).toBe(1);
    expect(results[1].rank).toBe(2);
    expect(results[1].timeBehindLeaderSeconds).toBeCloseTo(2, 8);
    expect(results[2].rank).toBeNull();
    expect(results[2].hasValidPerformanceData).toBe(false);
  });

  it('marks arrival times within tolerance as approximately tied', () => {
    const players = [makePlayer('one', 10), makePlayer('two', 10.1)];
    const profiles: PerformanceProfileMap = { one: success('one', 5), two: success('two', 5) };
    const results = calculateComparisonRanking(players, { x: 0, y: 0 }, profiles);
    expect(results[0].rank).toBe(1);
    expect(results[1].rank).toBe(1);
    expect(results.every((result) => result.isApproximateTie)).toBe(true);
  });

});
