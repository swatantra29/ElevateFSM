// =============================================================================
// ControlPanel – Request builder + playback controls
// =============================================================================

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Zap,
  Trash2,
  Plus,
} from 'lucide-react';
import { useElevatorStore } from '../store/elevatorStore';
import { simulateElevator } from '../api/client';
import type { Floor } from '@elevate-fsm/shared';

const FLOORS: Floor[] = [1, 2, 3];
const FLOOR_LABELS: Record<Floor, string> = {
  1: 'Ground (F1)',
  2: 'First (F2)',
  3: 'Second (F3)',
};
const SPEED_OPTIONS = [0.5, 1, 1.5, 2, 3];

export default function ControlPanel() {
  const {
    pendingRequests,
    startFloor,
    isLoading,
    error,
    playbackMode,
    playbackSpeed,
    steps,
    currentStepIndex,
    trace,
    addRequest,
    removeRequest,
    clearRequests,
    setStartFloor,
    setPlaybackSpeed,
    loadTrace,
    setLoading,
    setError,
    play,
    pause,
    stepForward,
    reset,
  } = useElevatorStore();

  const [selectedFloor, setSelectedFloor] = useState<Floor>(2);

  const handleSimulate = async () => {
    if (pendingRequests.length === 0) {
      setError('Add at least one floor request before simulating.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await simulateElevator(pendingRequests, startFloor);
      if (!res.success) {
        setError(res.error ?? 'Simulation failed');
      } else {
        loadTrace(res.trace);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const hasTrace = trace !== null;
  const isPlaying = playbackMode === 'playing';
  const isDone = playbackMode === 'done';
  const progress = steps.length > 0 ? (currentStepIndex + 1) / steps.length : 0;

  return (
    <div className="flex flex-col gap-5 h-full overflow-y-auto transition-log pr-1">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Zap size={16} className="text-brand-400" />
          EFSM Control Panel
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Build a request sequence and run the simulation.
        </p>
      </div>

      {/* ── Start floor picker ────────────────────────────────────────────── */}
      <section className="space-y-2">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Start Floor
        </label>
        <div className="flex gap-2">
          {FLOORS.map((f) => (
            <button
              key={f}
              onClick={() => setStartFloor(f)}
              className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all duration-200 active:scale-95 ${
                startFloor === f
                  ? 'bg-brand-600/40 border-brand-500 text-brand-200'
                  : 'bg-surface-700 border-white/10 text-slate-400 hover:border-brand-500/40 hover:text-slate-200'
              }`}
            >
              F{f}
            </button>
          ))}
        </div>
      </section>

      {/* ── Add request ────────────────────────────────────────────────────── */}
      <section className="space-y-2">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Add Floor Request
        </label>
        <div className="flex gap-2">
          <select
            value={selectedFloor}
            onChange={(e) => setSelectedFloor(Number(e.target.value) as Floor)}
            className="flex-1 bg-surface-700 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-200 outline-none focus:border-brand-500 transition-colors"
          >
            {FLOORS.map((f) => (
              <option key={f} value={f}>
                {FLOOR_LABELS[f]}
              </option>
            ))}
          </select>
          <button
            onClick={() => addRequest(selectedFloor)}
            className="btn-primary flex items-center gap-1.5 px-3"
            disabled={pendingRequests.length >= 10}
          >
            <Plus size={14} />
            Add
          </button>
        </div>

        {/* Request queue */}
        <div className="space-y-1 min-h-[60px]">
          <AnimatePresence mode="popLayout">
            {pendingRequests.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-slate-600 text-center py-4 border border-dashed border-white/5 rounded-xl"
              >
                No requests yet. Add floor requests above.
              </motion.div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {pendingRequests.map((floor, i) => (
                  <motion.button
                    key={`${floor}-${i}`}
                    layout
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    onClick={() => removeRequest(i)}
                    title="Click to remove"
                    className="px-2.5 py-1 bg-brand-600/30 border border-brand-500/40 rounded-lg text-xs font-mono text-brand-300 hover:bg-red-900/30 hover:border-red-500/40 hover:text-red-300 transition-all duration-200"
                  >
                    F{floor} ×
                  </motion.button>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Clear + Simulate */}
        <div className="flex gap-2">
          <button
            onClick={clearRequests}
            className="btn-ghost flex items-center gap-1.5 px-3 py-2 text-sm"
            disabled={pendingRequests.length === 0}
          >
            <Trash2 size={13} />
            Clear
          </button>
          <button
            onClick={handleSimulate}
            disabled={isLoading || pendingRequests.length === 0}
            className="flex-1 btn-primary flex items-center justify-center gap-2 py-2"
          >
            {isLoading ? (
              <>
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Simulating…
              </>
            ) : (
              <>
                <Zap size={14} />
                Run Simulation
              </>
            )}
          </button>
        </div>
      </section>

      {/* ── Error ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="px-3 py-2 bg-red-900/30 border border-red-500/30 rounded-xl text-xs text-red-300"
          >
            ⚠ {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Playback controls ─────────────────────────────────────────────── */}
      {hasTrace && (
        <section className="space-y-3">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Playback
          </label>

          {/* Progress bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>
                Step {Math.max(0, currentStepIndex + 1)} / {steps.length}
              </span>
              <span>{isDone ? '✓ Complete' : `${Math.round(progress * 100)}%`}</span>
            </div>
            <div className="h-1.5 bg-surface-600 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-brand-500 rounded-full"
                animate={{ width: `${progress * 100}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <button
              onClick={reset}
              className="btn-ghost p-2 rounded-xl"
              title="Reset"
            >
              <RotateCcw size={15} />
            </button>
            <button
              onClick={isPlaying ? pause : play}
              className="btn-primary flex-1 flex items-center justify-center gap-2 py-2"
              disabled={isDone && !isPlaying}
            >
              {isPlaying ? (
                <>
                  <Pause size={14} /> Pause
                </>
              ) : isDone ? (
                <>✓ Done</>
              ) : (
                <>
                  <Play size={14} /> Play
                </>
              )}
            </button>
            <button
              onClick={stepForward}
              className="btn-ghost p-2 rounded-xl"
              title="Step forward"
              disabled={isPlaying || isDone}
            >
              <SkipForward size={15} />
            </button>
          </div>

          {/* Speed */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Speed:</span>
            <div className="flex gap-1 flex-1">
              {SPEED_OPTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => setPlaybackSpeed(s)}
                  className={`flex-1 py-1 rounded-lg text-xs font-mono transition-all duration-200 ${
                    playbackSpeed === s
                      ? 'bg-brand-600/50 text-brand-200 border border-brand-500'
                      : 'bg-surface-700 text-slate-500 border border-white/5 hover:text-slate-300'
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Summary ───────────────────────────────────────────────────────── */}
      {hasTrace && trace && (
        <section className="space-y-2">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Result Summary
          </label>
          <div className="bg-surface-700/40 rounded-xl p-3 space-y-1.5 border border-white/5">
            <Row label="Final State" value={trace.finalState} mono />
            <Row label="Final Floor" value={`F${trace.finalFloor}`} mono />
            <Row label="Steps" value={String(trace.transitions.length)} mono />
            <Row
              label="Inputs"
              value={trace.inputSequence.join(' → ')}
              mono
              small
            />
          </div>
        </section>
      )}
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  small,
}: {
  label: string;
  value: string;
  mono?: boolean;
  small?: boolean;
}) {
  return (
    <div className="flex justify-between items-start gap-2">
      <span className="text-xs text-slate-500">{label}</span>
      <span
        className={`text-right ${mono ? 'font-mono' : ''} ${small ? 'text-[10px]' : 'text-xs'} text-slate-200 max-w-[140px] break-all`}
      >
        {value}
      </span>
    </div>
  );
}
