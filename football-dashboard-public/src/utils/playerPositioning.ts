import type { NormalizedPosition, PitchDimensions, Player, TeamVisibilityMode } from '../types/football';
import { normalizedToPitchCoordinates } from './formationPositioning';

export type ManualPlayerPositions = Record<string, NormalizedPosition>;

export function applyManualPlayerPositions(
  players: Player[],
  manualPositions: ManualPlayerPositions,
  dimensions: PitchDimensions,
): Player[] {
  return players.map((player) => {
    const manualPosition = manualPositions[player.id];
    return manualPosition
      ? { ...player, position: normalizedToPitchCoordinates(manualPosition, dimensions) }
      : player;
  });
}

export function clearTeamManualPositions(
  manualPositions: ManualPlayerPositions,
  players: Player[],
  teamId: string,
): ManualPlayerPositions {
  const teamPlayerIds = new Set(players.filter((player) => player.teamId === teamId).map((player) => player.id));
  return Object.fromEntries(Object.entries(manualPositions).filter(([playerId]) => !teamPlayerIds.has(playerId)));
}

export function isTeamVisible(teamId: string, mode: TeamVisibilityMode): boolean {
  return mode === 'both' || (mode === 'home-only' && teamId === 'home') || (mode === 'away-only' && teamId === 'away');
}
