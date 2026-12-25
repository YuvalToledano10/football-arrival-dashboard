import type { PlayerArrivalMeasurement } from '../types/football';

export const ARRIVAL_TIME_TIE_TOLERANCE_SECONDS = 0.05;

export type ArrivalComparison =
  | { status: 'insufficient'; differenceSeconds: null; winner: null }
  | { status: 'tie'; differenceSeconds: number; winner: null }
  | { status: 'winner'; differenceSeconds: number; winner: 'primary' | 'secondary' };

export function compareArrivalMeasurements(
  primary: PlayerArrivalMeasurement | null,
  secondary: PlayerArrivalMeasurement | null,
  toleranceSeconds = ARRIVAL_TIME_TIE_TOLERANCE_SECONDS,
): ArrivalComparison {
  if (primary?.arrivalSeconds === null || primary?.arrivalSeconds === undefined
    || secondary?.arrivalSeconds === null || secondary?.arrivalSeconds === undefined) {
    return { status: 'insufficient', differenceSeconds: null, winner: null };
  }

  const differenceSeconds = Math.abs(primary.arrivalSeconds - secondary.arrivalSeconds);
  if (differenceSeconds <= toleranceSeconds) {
    return { status: 'tie', differenceSeconds, winner: null };
  }

  return {
    status: 'winner',
    differenceSeconds,
    winner: primary.arrivalSeconds < secondary.arrivalSeconds ? 'primary' : 'secondary',
  };
}
