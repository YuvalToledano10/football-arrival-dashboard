import { useEffect, useState } from 'react';
import type { NormalizedPosition, TacticalSettings, TacticalStep } from '../types/football';

const STORAGE_KEY = 'tactical-sequence-steps-v1';

function loadSteps(): TacticalStep[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TacticalStep[]) : [];
  } catch {
    return [];
  }
}

type StepSnapshot = {
  tacticalSettings: TacticalSettings;
  manualPositions: Record<string, NormalizedPosition>;
  ballPosition: NormalizedPosition;
  ballHolderId?: string | null;
};

export function useTacticalSequence() {
  const [steps, setSteps] = useState<TacticalStep[]>(() => loadSteps());
  const [currentStepIndex, setCurrentStepIndex] = useState<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(steps));
    } catch {
      // Storage unavailable (private browsing, quota) — steps stay in memory only.
    }
  }, [steps]);

  const addStep = (snapshot: StepSnapshot, label?: string) => {
    const step: TacticalStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: label?.trim() || `שלב ${steps.length + 1}`,
      tacticalSettings: snapshot.tacticalSettings,
      manualPositions: snapshot.manualPositions,
      ballPosition: snapshot.ballPosition,
      ballHolderId: snapshot.ballHolderId ?? null,
    };
    setSteps((current) => [...current, step]);
    setCurrentStepIndex(steps.length);
  };

  const removeStep = (id: string) => {
    setSteps((current) => current.filter((step) => step.id !== id));
    setCurrentStepIndex(null);
  };

  const clearAllSteps = () => {
    setSteps([]);
    setCurrentStepIndex(null);
  };

  const replaceSteps = (newSteps: TacticalStep[]) => {
    setSteps(newSteps);
    setCurrentStepIndex(null);
  };

  return { steps, currentStepIndex, setCurrentStepIndex, addStep, removeStep, clearAllSteps, replaceSteps };
}
