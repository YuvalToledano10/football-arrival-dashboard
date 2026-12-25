import type { Player, Team } from '../types/football';

export const teams: Team[] = [
  { id: 'home', name: 'מכבי כחול', shortName: 'כחול', color: 'blue' },
  { id: 'away', name: 'הפועל אדום', shortName: 'אדום', color: 'red' },
];

export const players: Player[] = [
  { id: 'h1', name: '#1', shirtNumber: 1, teamId: 'home', position: { x: 8, y: 34 }, performanceProfileId: 'h1' },
  { id: 'h2', name: '#4', shirtNumber: 4, teamId: 'home', position: { x: 24, y: 14 }, performanceProfileId: 'h2' },
  { id: 'h3', name: '#5', shirtNumber: 5, teamId: 'home', position: { x: 25, y: 34 }, performanceProfileId: 'h3' },
  { id: 'h4', name: '#2', shirtNumber: 2, teamId: 'home', position: { x: 24, y: 54 }, performanceProfileId: 'h4' },
  { id: 'h5', name: '#8', shirtNumber: 8, teamId: 'home', position: { x: 44, y: 23 }, performanceProfileId: 'h5' },
  { id: 'h6', name: '#10', shirtNumber: 10, teamId: 'home', position: { x: 48, y: 45 }, performanceProfileId: 'h6' },
  { id: 'h7', name: '#9', shirtNumber: 9, teamId: 'home', position: { x: 64, y: 34 }, performanceProfileId: 'h7' },
  { id: 'h8', name: '#6', shirtNumber: 6, teamId: 'home', position: { x: 53, y: 12 }, performanceProfileId: 'h8' },
  { id: 'h9', name: '#7', shirtNumber: 7, teamId: 'home', position: { x: 58, y: 28 }, performanceProfileId: 'h9' },
  { id: 'h10', name: '#11', shirtNumber: 11, teamId: 'home', position: { x: 59, y: 42 }, performanceProfileId: 'h10' },
  { id: 'h11', name: '#14', shirtNumber: 14, teamId: 'home', position: { x: 52, y: 57 }, performanceProfileId: 'h11' },
  { id: 'a1', name: '#1', shirtNumber: 1, teamId: 'away', position: { x: 97, y: 34 }, performanceProfileId: 'a1' },
  { id: 'a2', name: '#3', shirtNumber: 3, teamId: 'away', position: { x: 80, y: 14 }, performanceProfileId: 'a2' },
  { id: 'a3', name: '#6', shirtNumber: 6, teamId: 'away', position: { x: 81, y: 34 }, performanceProfileId: 'a3' },
  { id: 'a4', name: '#12', shirtNumber: 12, teamId: 'away', position: { x: 80, y: 54 }, performanceProfileId: 'a4' },
  { id: 'a5', name: '#7', shirtNumber: 7, teamId: 'away', position: { x: 61, y: 20 }, performanceProfileId: 'a5' },
  { id: 'a6', name: '#11', shirtNumber: 11, teamId: 'away', position: { x: 59, y: 49 }, performanceProfileId: 'a6' },
  // This player intentionally has no profile so the missing-data state can be verified.
  { id: 'a7', name: '#19', shirtNumber: 19, teamId: 'away', position: { x: 43, y: 34 }, performanceProfileId: 'missing-a7' },
  { id: 'a8', name: '#8', shirtNumber: 8, teamId: 'away', position: { x: 52, y: 11 }, performanceProfileId: 'a8' },
  { id: 'a9', name: '#10', shirtNumber: 10, teamId: 'away', position: { x: 49, y: 25 }, performanceProfileId: 'a9' },
  { id: 'a10', name: '#15', shirtNumber: 15, teamId: 'away', position: { x: 49, y: 43 }, performanceProfileId: 'a10' },
  { id: 'a11', name: '#17', shirtNumber: 17, teamId: 'away', position: { x: 52, y: 57 }, performanceProfileId: 'a11' },
];

// Squad members beyond the starting 11 (synthetic demo data).
// Data-only for now — not rendered on the pitch, ready for a future substitution feature.
export const benchPlayers: Player[] = [
  { id: 'bench1', name: '#12', shirtNumber: 12, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench1' },
  { id: 'bench2', name: '#13', shirtNumber: 13, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench2' },
  { id: 'bench3', name: '#15', shirtNumber: 15, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench3' },
  { id: 'bench4', name: '#16', shirtNumber: 16, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench4' },
  { id: 'bench5', name: '#17', shirtNumber: 17, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench5' },
  { id: 'bench6', name: '#18', shirtNumber: 18, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench6' },
  { id: 'bench7', name: '#20', shirtNumber: 20, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench7' },
  { id: 'bench8', name: '#21', shirtNumber: 21, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench8' },
  { id: 'bench9', name: '#22', shirtNumber: 22, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench9' },
  { id: 'bench10', name: '#23', shirtNumber: 23, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench10' },
  { id: 'bench11', name: '#24', shirtNumber: 24, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench11' },
  { id: 'bench12', name: '#25', shirtNumber: 25, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench12' },
  { id: 'bench13', name: '#26', shirtNumber: 26, teamId: 'home', position: { x: 0, y: 0 }, performanceProfileId: 'bench13' },
];
