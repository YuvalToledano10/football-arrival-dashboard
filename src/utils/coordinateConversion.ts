import {
  DEFAULT_PITCH_DIMENSIONS,
  type PitchDimensions,
  type Position,
} from '../types/football';

export type ScreenPoint = { x: number; y: number };
export type PitchScreenRect = { left: number; top: number; width: number; height: number };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function screenCoordinatesToPitchCoordinates(
  screenPoint: ScreenPoint,
  rect: PitchScreenRect,
  dimensions: PitchDimensions = DEFAULT_PITCH_DIMENSIONS,
): Position {
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };

  return {
    x: clamp(((screenPoint.x - rect.left) / rect.width) * dimensions.lengthMeters, 0, dimensions.lengthMeters),
    y: clamp(((screenPoint.y - rect.top) / rect.height) * dimensions.widthMeters, 0, dimensions.widthMeters),
  };
}

export function pitchCoordinatesToScreenCoordinates(
  pitchPoint: Position,
  rect: PitchScreenRect,
  dimensions: PitchDimensions = DEFAULT_PITCH_DIMENSIONS,
): ScreenPoint {
  return {
    x: rect.left + (pitchPoint.x / dimensions.lengthMeters) * rect.width,
    y: rect.top + (pitchPoint.y / dimensions.widthMeters) * rect.height,
  };
}
