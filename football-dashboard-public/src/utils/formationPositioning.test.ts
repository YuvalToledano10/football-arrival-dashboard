import { describe, expect, it } from 'vitest';
import { formations } from '../data/formations';
import { pitchPresets } from '../data/pitchPresets';
import { players } from '../data/mockPlayers';
import { findMatchingPitchPreset, validatePitchDimensions } from './pitchDimensions';
import { normalizedToPitchCoordinates, orientFormationPosition, pitchCoordinatesToNormalized, positionTeamPlayers } from './formationPositioning';

describe('formation templates', () => {
  it.each(formations)('$id contains 11 positions and one goalkeeper', (formation) => {
    expect(formation.positions).toHaveLength(11);
    expect(formation.positions.filter((position) => position.role === 'goalkeeper')).toHaveLength(1);
  });

  it('mirrors the away formation horizontally', () => {
    expect(orientFormationPosition({ x: 0.15, y: 0.3 }, 'away')).toEqual({ x: 0.85, y: 0.3 });
    expect(orientFormationPosition({ x: 0.15, y: 0.3 }, 'home')).toEqual({ x: 0.15, y: 0.3 });
  });
});

describe('normalized pitch positioning', () => {
  it('converts normalized positions to pitch coordinates', () => {
    expect(normalizedToPitchCoordinates({ x: 0.5, y: 0.25 }, { lengthMeters: 100, widthMeters: 64 })).toEqual({ x: 50, y: 16 });
  });

  it('preserves a relative location through a pitch resize', () => {
    const normalized = pitchCoordinatesToNormalized({ x: 52.5, y: 34 }, { lengthMeters: 105, widthMeters: 68 });
    expect(normalizedToPitchCoordinates(normalized, { lengthMeters: 100, widthMeters: 64 })).toEqual({ x: 50, y: 32 });
  });

  it('repositions players without changing their identity or metadata', () => {
    const homePlayers = players.filter((player) => player.teamId === 'home');
    const positioned = positionTeamPlayers(homePlayers, formations[2], 'home', { lengthMeters: 105, widthMeters: 68 });
    expect(positioned).toHaveLength(11);
    expect(positioned[4].id).toBe(homePlayers[4].id);
    expect(positioned[4].name).toBe(homePlayers[4].name);
    expect(positioned[4].performanceProfileId).toBe(homePlayers[4].performanceProfileId);
    expect(positioned[4].position).not.toEqual(homePlayers[4].position);
  });
});

describe('pitch dimensions and presets', () => {
  it('finds a matching preset and identifies custom dimensions', () => {
    expect(findMatchingPitchPreset({ lengthMeters: 105, widthMeters: 68 }, pitchPresets)?.id).toBe('standard');
    expect(findMatchingPitchPreset({ lengthMeters: 102, widthMeters: 66 }, pitchPresets)).toBeNull();
  });

  it.each([
    { lengthMeters: 0, widthMeters: 68 },
    { lengthMeters: -10, widthMeters: 68 },
    { lengthMeters: Number.NaN, widthMeters: 68 },
    { lengthMeters: 105, widthMeters: 0 },
  ])('rejects invalid dimensions: $lengthMeters × $widthMeters', (dimensions) => {
    expect(validatePitchDimensions(dimensions)).toBe(false);
  });
});
