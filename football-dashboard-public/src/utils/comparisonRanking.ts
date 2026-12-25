import type { PerformanceProfileMap } from '../hooks/usePlayerPerformanceProfiles';
import type { Player, PlayerComparisonResult, Position } from '../types/football';
import { calculateArrivalTime } from './arrivalTimeCalculation';
import { ARRIVAL_TIME_TIE_TOLERANCE_SECONDS } from './comparisonCalculation';
import { calculateDistance } from './distanceCalculation';

export function calculateComparisonRanking(
  players: Player[],
  target: Position | null,
  profiles: PerformanceProfileMap,
): PlayerComparisonResult[] {
  if (!target) return players.map((player) => ({
    playerId: player.id,
    distanceMeters: 0,
    arrivalTimeSeconds: null,
    rank: null,
    timeBehindLeaderSeconds: null,
    hasValidPerformanceData: profiles[player.id]?.status === 'success',
    isApproximateTie: false,
  }));

  const baseResults: PlayerComparisonResult[] = players.map((player) => {
    const distanceMeters = calculateDistance(player.position, target);
    const profile = profiles[player.id]?.data;
    const arrival = profile ? calculateArrivalTime(distanceMeters, profile) : null;
    return {
      playerId: player.id,
      distanceMeters,
      arrivalTimeSeconds: arrival?.valid ? arrival.seconds : null,
      rank: null,
      timeBehindLeaderSeconds: null,
      hasValidPerformanceData: Boolean(arrival?.valid),
      isApproximateTie: false,
    };
  });

  const valid = baseResults
    .filter((result) => result.arrivalTimeSeconds !== null)
    .sort((a, b) => a.arrivalTimeSeconds! - b.arrivalTimeSeconds!);
  const leaderTime = valid[0]?.arrivalTimeSeconds ?? null;
  let previousRank = 0;

  valid.forEach((result, index) => {
    const previous = valid[index - 1];
    const tiedWithPrevious = Boolean(previous && Math.abs(result.arrivalTimeSeconds! - previous.arrivalTimeSeconds!) <= ARRIVAL_TIME_TIE_TOLERANCE_SECONDS);
    result.rank = tiedWithPrevious ? previousRank : index + 1;
    previousRank = result.rank;
    result.timeBehindLeaderSeconds = result.arrivalTimeSeconds! - leaderTime!;
    result.isApproximateTie = tiedWithPrevious || Boolean(valid[index + 1]
      && Math.abs(valid[index + 1].arrivalTimeSeconds! - result.arrivalTimeSeconds!) <= ARRIVAL_TIME_TIE_TOLERANCE_SECONDS);
  });

  return [...valid, ...baseResults.filter((result) => result.arrivalTimeSeconds === null)];
}
