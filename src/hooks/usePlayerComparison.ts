import { useMemo, useState } from 'react';
import type { PlayerComparisonSelection } from '../types/football';

export const MAX_COMPARISON_PLAYERS = 6;
export const COMPARISON_LIMIT_MESSAGE = `ניתן להשוות עד ${MAX_COMPARISON_PLAYERS} שחקנים במקביל`;

const initialSelection: PlayerComparisonSelection = {
  mode: 'single',
  primaryPlayerId: null,
  comparedPlayerIds: [],
};

export function usePlayerComparison() {
  const [selection, setSelection] = useState<PlayerComparisonSelection>(initialSelection);
  const [message, setMessage] = useState<string | null>(null);

  const selectedPlayerIds = useMemo(() => selection.primaryPlayerId
    ? [selection.primaryPlayerId, ...selection.comparedPlayerIds]
    : [], [selection]);

  const setMode = (mode: PlayerComparisonSelection['mode']) => {
    setMessage(null);
    setSelection((current) => ({
      mode,
      primaryPlayerId: current.primaryPlayerId ?? current.comparedPlayerIds[0] ?? null,
      comparedPlayerIds: mode === 'multi'
        ? current.primaryPlayerId ? current.comparedPlayerIds : current.comparedPlayerIds.slice(1)
        : [],
    }));
  };

  const togglePlayer = (playerId: string) => {
    setMessage(null);
    if (selection.mode === 'multi'
      && selection.primaryPlayerId !== playerId
      && !selection.comparedPlayerIds.includes(playerId)
      && Boolean(selection.primaryPlayerId)
      && 1 + selection.comparedPlayerIds.length >= MAX_COMPARISON_PLAYERS) {
      setMessage(COMPARISON_LIMIT_MESSAGE);
      return;
    }
    setSelection((current) => {
      if (current.mode === 'single') {
        return { ...current, primaryPlayerId: current.primaryPlayerId === playerId ? null : playerId, comparedPlayerIds: [] };
      }
      if (current.primaryPlayerId === playerId) {
        return {
          ...current,
          primaryPlayerId: current.comparedPlayerIds[0] ?? null,
          comparedPlayerIds: current.comparedPlayerIds.slice(1),
        };
      }
      if (current.comparedPlayerIds.includes(playerId)) {
        return { ...current, comparedPlayerIds: current.comparedPlayerIds.filter((id) => id !== playerId) };
      }
      if (!current.primaryPlayerId) return { ...current, primaryPlayerId: playerId };
      return { ...current, comparedPlayerIds: [...current.comparedPlayerIds, playerId] };
    });
  };

  const clear = () => {
    setMessage(null);
    setSelection((current) => ({ ...current, primaryPlayerId: null, comparedPlayerIds: [] }));
  };

  const retainVisiblePlayers = (visibleIds: Set<string>) => {
    setMessage(null);
    setSelection((current) => {
      const remaining = [current.primaryPlayerId, ...current.comparedPlayerIds]
        .filter((id): id is string => Boolean(id && visibleIds.has(id)));
      return { ...current, primaryPlayerId: remaining[0] ?? null, comparedPlayerIds: remaining.slice(1) };
    });
  };

  return { selection, selectedPlayerIds, message, setMode, togglePlayer, clear, retainVisiblePlayers };
}
