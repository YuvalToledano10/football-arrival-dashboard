import type { PitchDimensions, PitchPreset } from '../types/football';

export const PITCH_DIMENSION_LIMITS = {
  minLengthMeters: 45,
  maxLengthMeters: 130,
  minWidthMeters: 30,
  maxWidthMeters: 100,
} as const;

export function validatePitchDimensions(dimensions: PitchDimensions): boolean {
  const { lengthMeters, widthMeters } = dimensions;
  return Number.isFinite(lengthMeters)
    && Number.isFinite(widthMeters)
    && lengthMeters >= PITCH_DIMENSION_LIMITS.minLengthMeters
    && lengthMeters <= PITCH_DIMENSION_LIMITS.maxLengthMeters
    && widthMeters >= PITCH_DIMENSION_LIMITS.minWidthMeters
    && widthMeters <= PITCH_DIMENSION_LIMITS.maxWidthMeters;
}

export function findMatchingPitchPreset(
  dimensions: PitchDimensions,
  presets: PitchPreset[],
): PitchPreset | null {
  return presets.find((preset) => preset.lengthMeters === dimensions.lengthMeters
    && preset.widthMeters === dimensions.widthMeters) ?? null;
}
