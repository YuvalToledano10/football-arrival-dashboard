import { describe, expect, it } from 'vitest';
import { players } from '../data/mockPlayers';
import { applyManualPlayerPositions, clearTeamManualPositions, isTeamVisible } from './playerPositioning';

describe('manual player positioning', () => {
  it('applies normalized positions for the current pitch dimensions', () => {
    const result = applyManualPlayerPositions([players[0]], { h1: { x: 0.5, y: 0.25 } }, { lengthMeters: 100, widthMeters: 64 });
    expect(result[0].position).toEqual({ x: 50, y: 16 });
  });

  it('clears only one team manual positions', () => {
    const result = clearTeamManualPositions({ h2: { x: .2, y: .2 }, a2: { x: .8, y: .8 } }, players, 'home');
    expect(result.h2).toBeUndefined();
    expect(result.a2).toEqual({ x: .8, y: .8 });
  });

  it('filters visibility without mutating player data', () => {
    expect(isTeamVisible('home', 'home-only')).toBe(true);
    expect(isTeamVisible('away', 'home-only')).toBe(false);
    expect(isTeamVisible('away', 'both')).toBe(true);
  });
});
