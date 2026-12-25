import type {
  FormationTemplate,
  NormalizedPosition,
  PitchDimensions,
  Player,
  Position,
} from '../types/football';

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function normalizedToPitchCoordinates(
  position: NormalizedPosition,
  dimensions: PitchDimensions,
): Position {
  return {
    x: clamp01(position.x) * dimensions.lengthMeters,
    y: clamp01(position.y) * dimensions.widthMeters,
  };
}

export function pitchCoordinatesToNormalized(
  position: Position,
  dimensions: PitchDimensions,
): NormalizedPosition {
  if (dimensions.lengthMeters <= 0 || dimensions.widthMeters <= 0) return { x: 0, y: 0 };
  return {
    x: clamp01(position.x / dimensions.lengthMeters),
    y: clamp01(position.y / dimensions.widthMeters),
  };
}

export function orientFormationPosition(
  position: NormalizedPosition,
  orientation: 'home' | 'away',
): NormalizedPosition {
  return orientation === 'away' ? { x: 1 - position.x, y: position.y } : { ...position };
}

export function positionTeamPlayers(
  players: Player[],
  formation: FormationTemplate,
  orientation: 'home' | 'away',
  dimensions: PitchDimensions,
): Player[] {
  return players.map((player, index) => {
    const slot = formation.positions[index];
    if (!slot) return player;
    const normalized = orientFormationPosition(slot, orientation);
    return { ...player, position: normalizedToPitchCoordinates(normalized, dimensions) };
  });
}
