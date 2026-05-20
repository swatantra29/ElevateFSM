// =============================================================================
// Zustand store – ElevateFSM UI state
// Manages simulation state, animation queue, and playback controls
// =============================================================================

import { create } from 'zustand';
import type { SimulationTrace, TransitionRecord, Floor, ElevatorState } from '@elevate-fsm/shared';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PlaybackMode = 'idle' | 'playing' | 'paused' | 'done';

export interface AnimationStep {
  record: TransitionRecord;
  completed: boolean;
}

export interface ElevatorUIState {
  // ── Simulation data ────────────────────────────────────────────────────────
  trace: SimulationTrace | null;
  steps: AnimationStep[];
  currentStepIndex: number;

  // ── Display state (driven by animation queue) ─────────────────────────────
  displayState: ElevatorState;
  displayFloor: Floor;
  isMoving: boolean;
  doorOpen: boolean;

  // ── Playback controls ─────────────────────────────────────────────────────
  playbackMode: PlaybackMode;
  playbackSpeed: number; // multiplier 0.5x – 3x

  // ── Request builder ───────────────────────────────────────────────────────
  pendingRequests: Floor[];
  startFloor: Floor;
  isLoading: boolean;
  error: string | null;

  // ── Actions ───────────────────────────────────────────────────────────────
  addRequest: (floor: Floor) => void;
  removeRequest: (index: number) => void;
  clearRequests: () => void;
  setStartFloor: (floor: Floor) => void;
  setPlaybackSpeed: (speed: number) => void;

  loadTrace: (trace: SimulationTrace) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  play: () => void;
  pause: () => void;
  stepForward: () => void;
  reset: () => void;

  // Internal: advance animation to step index
  _advanceToStep: (index: number) => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useElevatorStore = create<ElevatorUIState>((set, get) => ({
  // ── Initial state ──────────────────────────────────────────────────────────
  trace: null,
  steps: [],
  currentStepIndex: -1,

  displayState: 'F1',
  displayFloor: 1,
  isMoving: false,
  doorOpen: false,

  playbackMode: 'idle',
  playbackSpeed: 1,

  pendingRequests: [],
  startFloor: 1,
  isLoading: false,
  error: null,

  // ── Actions ───────────────────────────────────────────────────────────────

  addRequest: (floor) =>
    set((s) => ({
      pendingRequests:
        s.pendingRequests.length < 10
          ? [...s.pendingRequests, floor]
          : s.pendingRequests,
    })),

  removeRequest: (index) =>
    set((s) => ({
      pendingRequests: s.pendingRequests.filter((_, i) => i !== index),
    })),

  clearRequests: () => set({ pendingRequests: [] }),

  setStartFloor: (floor) => set({ startFloor: floor }),

  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),

  loadTrace: (trace) => {
    const steps: AnimationStep[] = trace.transitions.map((r) => ({
      record: r,
      completed: false,
    }));
    set({
      trace,
      steps,
      currentStepIndex: -1,
      displayState: trace.transitions[0]?.fromState ?? 'F1',
      displayFloor: (trace.transitions[0]?.currentFloor ?? 1) as Floor,
      isMoving: false,
      doorOpen: false,
      playbackMode: 'paused',
      error: null,
    });
  },

  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),

  play: () => set({ playbackMode: 'playing' }),
  pause: () => set({ playbackMode: 'paused' }),

  stepForward: () => {
    const { steps, currentStepIndex } = get();
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      get()._advanceToStep(nextIndex);
    }
  },

  reset: () => {
    const { trace } = get();
    set({
      currentStepIndex: -1,
      displayState: trace?.transitions[0]?.fromState ?? 'F1',
      displayFloor: (trace?.transitions[0]?.currentFloor ?? 1) as Floor,
      isMoving: false,
      doorOpen: false,
      playbackMode: trace ? 'paused' : 'idle',
      steps: (get().steps ?? []).map((s) => ({ ...s, completed: false })),
    });
  },

  _advanceToStep: (index) => {
    const { steps } = get();
    if (index < 0 || index >= steps.length) return;

    const step = steps[index];
    const rec = step.record;

    const isMoving = rec.toState === 'MOVING_UP' || rec.toState === 'MOVING_DOWN';
    const doorOpen = rec.outputs.includes('OPEN_DOOR');

    const updatedSteps = steps.map((s, i) =>
      i <= index ? { ...s, completed: true } : s,
    );

    set({
      currentStepIndex: index,
      displayState: rec.toState,
      displayFloor: rec.currentFloor,
      isMoving,
      doorOpen,
      steps: updatedSteps,
      playbackMode: index === steps.length - 1 ? 'done' : get().playbackMode,
    });
  },
}));
