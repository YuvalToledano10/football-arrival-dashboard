import { useEffect, useState } from 'react';
import type { TacticalStep } from '../types/football';

const STORAGE_KEY = 'tactical-moves-notebook-v1';

export type TacticalMove = {
  id: string;
  name: string;
  steps: TacticalStep[];
  createdAt: string;
};

function loadMoves(): TacticalMove[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TacticalMove[]) : [];
  } catch {
    return [];
  }
}

export function useTacticalMovesNotebook() {
  const [moves, setMoves] = useState<TacticalMove[]>(() => loadMoves());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(moves));
    } catch {
      // Storage unavailable — moves stay in memory only for this session.
    }
  }, [moves]);

  const saveMove = (name: string, steps: TacticalStep[]) => {
    if (!steps.length) return;
    const move: TacticalMove = {
      id: `move-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim() || `מהלך ${moves.length + 1}`,
      steps,
      createdAt: new Date().toISOString(),
    };
    setMoves((current) => [...current, move]);
  };

  const deleteMove = (id: string) => {
    setMoves((current) => current.filter((move) => move.id !== id));
  };

  return { moves, saveMove, deleteMove };
}
