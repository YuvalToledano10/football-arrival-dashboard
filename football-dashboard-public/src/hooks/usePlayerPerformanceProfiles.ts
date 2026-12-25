import { useEffect, useMemo, useState } from 'react';
import { PerformanceProfileNotFoundError, playerPerformanceService } from '../services/playerPerformanceService';
import type { PerformanceProfileState, Player } from '../types/football';

export type PerformanceProfileMap = Record<string, PerformanceProfileState>;
export const idlePerformanceState: PerformanceProfileState = { status: 'idle', data: null };

export function usePlayerPerformanceProfiles(players: Player[]): PerformanceProfileMap {
  const [profiles, setProfiles] = useState<PerformanceProfileMap>({});
  const profileKey = useMemo(() => players.map((player) => `${player.id}:${player.performanceProfileId}`).join('|'), [players]);

  useEffect(() => {
    let current = true;
    const requestedPlayers = players.map((player) => ({ id: player.id, profileId: player.performanceProfileId }));
    setProfiles((existing) => Object.fromEntries(requestedPlayers.map(({ id }) => [id, existing[id]?.status === 'success' ? existing[id] : { status: 'loading', data: null }])));

    requestedPlayers.forEach(({ id, profileId }) => {
      playerPerformanceService.getPlayerPerformance(profileId)
        .then((data) => current && setProfiles((existing) => ({ ...existing, [id]: { status: 'success', data } })))
        .catch((error: unknown) => {
          if (!current) return;
          setProfiles((existing) => ({
            ...existing,
            [id]: {
              status: 'error',
              data: null,
              message: error instanceof PerformanceProfileNotFoundError ? 'אין נתוני מהירות' : 'שגיאה בטעינת הנתונים',
            },
          }));
        });
    });
    return () => { current = false; };
  // profileKey is the stable identity of this player/profile selection.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileKey]);

  return profiles;
}
