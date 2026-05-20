// =============================================================================
// useSimulationPlayer – Orchestrates sequential animation from the step queue
// Resolves the temporal desynchronization between backend trace and UI
// =============================================================================

import { useEffect, useRef } from 'react';
import { useElevatorStore } from '../store/elevatorStore';

export function useSimulationPlayer() {
  const {
    steps,
    currentStepIndex,
    playbackMode,
    playbackSpeed,
    _advanceToStep,
    pause,
  } = useElevatorStore();

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPlayingRef = useRef(false);

  // Clear any pending timer
  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    isPlayingRef.current = playbackMode === 'playing';

    if (playbackMode !== 'playing') {
      clearTimer();
      return;
    }

    const nextIndex = currentStepIndex + 1;
    if (nextIndex >= steps.length) {
      pause();
      return;
    }

    const currentStep = steps[currentStepIndex];
    const durationMs =
      currentStepIndex === -1
        ? 0
        : (currentStep?.record.animationDurationMs ?? 500) / playbackSpeed;

    clearTimer();
    timerRef.current = setTimeout(() => {
      if (!isPlayingRef.current) return;

      _advanceToStep(nextIndex);
    }, durationMs);

    return clearTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playbackMode, currentStepIndex, playbackSpeed, steps.length]);

  return null;
}
