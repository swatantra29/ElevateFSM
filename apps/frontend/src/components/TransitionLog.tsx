// =============================================================================
// TransitionLog – Real-time step-by-step audit trail display
// =============================================================================

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useElevatorStore } from '../store/elevatorStore';
import type { ElevatorOutput } from '@elevate-fsm/shared';

const OUTPUT_COLORS: Record<ElevatorOutput, string> = {
  MOTOR_UP: 'text-amber-400',
  MOTOR_DOWN: 'text-amber-400',
  OPEN_DOOR: 'text-green-400',
  CLOSE_DOOR: 'text-orange-400',
  IDLE: 'text-slate-500',
};

const OUTPUT_ICONS: Record<ElevatorOutput, string> = {
  MOTOR_UP: '↑',
  MOTOR_DOWN: '↓',
  OPEN_DOOR: '🔓',
  CLOSE_DOOR: '🔒',
  IDLE: '…',
};

export default function TransitionLog() {
  const { steps, currentStepIndex } = useElevatorStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  const completedSteps = steps.filter((s) => s.completed);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [completedSteps.length]);

  if (steps.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-600 text-sm">
        Run a simulation to see the transition log.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto transition-log space-y-1 pr-1">
      <AnimatePresence mode="popLayout">
        {steps.map((step, i) => {
          if (!step.completed && i > currentStepIndex) return null;
          const rec = step.record;
          const isActive = i === currentStepIndex;

          return (
            <motion.div
              key={rec.step}
              layout
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className={`rounded-lg px-2.5 py-2 border text-[11px] font-mono transition-all duration-300 ${
                isActive
                  ? 'bg-brand-900/40 border-brand-500/40 shadow-md'
                  : 'bg-surface-700/30 border-white/5'
              }`}
            >
              {/* Step header */}
              <div className="flex items-center justify-between mb-1">
                <span className={`text-[10px] font-bold ${isActive ? 'text-brand-400' : 'text-slate-600'}`}>
                  STEP {String(rec.step).padStart(2, '0')}
                </span>
                <span className="text-slate-600 text-[10px]">F{rec.currentFloor}</span>
              </div>

              {/* Transition arrow */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-slate-400">{rec.fromState}</span>
                <span className="text-slate-600">──</span>
                <span className="text-brand-300 text-[10px]">[{rec.input}]</span>
                <span className="text-slate-600">──▶</span>
                <span className={isActive ? 'text-brand-200 font-bold' : 'text-slate-300'}>
                  {rec.toState}
                </span>
              </div>

              {/* Outputs */}
              <div className="flex gap-1.5 mt-1 flex-wrap">
                {rec.outputs.map((out) => (
                  <span
                    key={out}
                    className={`text-[10px] ${OUTPUT_COLORS[out as ElevatorOutput]}`}
                  >
                    {OUTPUT_ICONS[out as ElevatorOutput]} {out}
                  </span>
                ))}
              </div>

              {/* Queue */}
              {rec.pendingQueue.length > 0 && (
                <div className="mt-1 text-[10px] text-slate-600">
                  queue: [{rec.pendingQueue.map((f) => `F${f}`).join(', ')}]
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
      <div ref={bottomRef} />
    </div>
  );
}
