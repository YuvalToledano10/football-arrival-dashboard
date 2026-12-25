import type { PlayerPerformanceProfile } from '../types/football';

export type ArrivalTimeResult =
  | { valid: true; seconds: number; method: 'accelerated' | 'constant-speed' }
  | { valid: false; seconds: null; method: 'invalid'; reason: string };

export function calculateArrivalTime(
  distanceMeters: number,
  profile: Pick<PlayerPerformanceProfile, 'maxSpeedMps' | 'accelerationMps2' | 'reactionTimeSeconds'>,
): ArrivalTimeResult {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    return { valid: false, seconds: null, method: 'invalid', reason: 'Invalid distance' };
  }

  const { maxSpeedMps, accelerationMps2 } = profile;
  const reactionTime = profile.reactionTimeSeconds ?? 0;

  if (!Number.isFinite(maxSpeedMps) || maxSpeedMps <= 0) {
    return { valid: false, seconds: null, method: 'invalid', reason: 'Invalid maximum speed' };
  }
  if (!Number.isFinite(reactionTime) || reactionTime < 0) {
    return { valid: false, seconds: null, method: 'invalid', reason: 'Invalid reaction time' };
  }

  let runningTime: number;
  let method: 'accelerated' | 'constant-speed';

  if (accelerationMps2 !== undefined) {
    if (!Number.isFinite(accelerationMps2) || accelerationMps2 <= 0) {
      return { valid: false, seconds: null, method: 'invalid', reason: 'Invalid acceleration' };
    }
    const timeToMaxSpeed = maxSpeedMps / accelerationMps2;
    const distanceDuringAcceleration = 0.5 * accelerationMps2 * timeToMaxSpeed ** 2;

    runningTime = distanceMeters <= distanceDuringAcceleration
      ? Math.sqrt((2 * distanceMeters) / accelerationMps2)
      : timeToMaxSpeed + (distanceMeters - distanceDuringAcceleration) / maxSpeedMps;
    method = 'accelerated';
  } else {
    runningTime = distanceMeters / maxSpeedMps;
    method = 'constant-speed';
  }

  return { valid: true, seconds: reactionTime + runningTime, method };
}

/**
 * Inverse of calculateArrivalTime: given a total distance, a player's performance
 * profile, and elapsed time, returns what fraction (0 to 1) of that distance the
 * player has covered so far. Used to animate movement between tactical steps at
 * each player's real acceleration/max-speed profile rather than a linear tween.
 */
export function calculatePositionFraction(
  distanceMeters: number,
  profile: Pick<PlayerPerformanceProfile, 'maxSpeedMps' | 'accelerationMps2' | 'reactionTimeSeconds'>,
  elapsedSeconds: number,
): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) return 1;

  const arrival = calculateArrivalTime(distanceMeters, profile);
  if (!arrival.valid) return 1;
  if (elapsedSeconds >= arrival.seconds) return 1;

  const reactionTime = profile.reactionTimeSeconds ?? 0;
  if (elapsedSeconds <= reactionTime) return 0;
  const runningElapsed = elapsedSeconds - reactionTime;

  const { maxSpeedMps, accelerationMps2 } = profile;
  let distanceCovered: number;

  if (accelerationMps2 !== undefined && accelerationMps2 > 0) {
    const timeToMaxSpeed = maxSpeedMps / accelerationMps2;
    distanceCovered = runningElapsed <= timeToMaxSpeed
      ? 0.5 * accelerationMps2 * runningElapsed ** 2
      : (0.5 * accelerationMps2 * timeToMaxSpeed ** 2) + maxSpeedMps * (runningElapsed - timeToMaxSpeed);
  } else {
    distanceCovered = maxSpeedMps * runningElapsed;
  }

  return Math.min(1, Math.max(0, distanceCovered / distanceMeters));
}
