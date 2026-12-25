import { useEffect, useState } from 'react';
import { PerformanceProfileNotFoundError, playerPerformanceService } from '../services/playerPerformanceService';
import type { PerformanceProfileState, Player } from '../types/football';

const idleState: PerformanceProfileState = { status: 'idle', data: null };

export function usePlayerPerformance(player: Player | null): PerformanceProfileState {
  const [state, setState] = useState<PerformanceProfileState>(idleState);
  const profileId = player?.performanceProfileId ?? null;

  useEffect(() => {
    if (!profileId) {
      setState(idleState);
      return;
    }

    let current = true;
    setState({ status: 'loading', data: null });
    playerPerformanceService.getPlayerPerformance(profileId)
      .then((data) => current && setState({ status: 'success', data }))
      .catch((error: unknown) => {
        if (!current) return;
        setState({
          status: 'error',
          data: null,
          message: error instanceof PerformanceProfileNotFoundError
            ? 'לא נמצאו נתוני ביצוע עבור שחקן זה.'
            : 'אירעה שגיאה בטעינת נתוני הביצוע.',
        });
      });

    return () => { current = false; };
  }, [profileId]);

  return state;
}
