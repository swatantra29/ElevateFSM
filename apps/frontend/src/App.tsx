// =============================================================================
// App – Root component / layout orchestrator
// Split-pane: ControlPanel | ElevatorShaft + CabinPanel | FSMGraph + Log
// =============================================================================

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import ControlPanel from './components/ControlPanel';
import ElevatorShaft from './components/ElevatorShaft';
import FSMGraph from './components/FSMGraph';
import TransitionLog from './components/TransitionLog';
import CabinPanel from './components/CabinPanel';
import { useSimulationPlayer } from './hooks/useSimulationPlayer';
import { healthCheck } from './api/client';
import { useElevatorStore } from './store/elevatorStore';

export default function App() {
  // Mount the animation orchestrator
  useSimulationPlayer();

  const { setError } = useElevatorStore();

  // Health check on mount
  useEffect(() => {
    healthCheck().then((ok) => {
      if (!ok) {
        setError(
          'Backend unreachable. Start the backend with: npm run dev:backend',
        );
      }
    });
  }, [setError]);

  return (
    <div className="h-screen w-screen bg-surface-900 flex flex-col overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-white/5 bg-surface-800/50 backdrop-blur-sm flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="text-2xl">🏢</div>
          <div>
            <h1 className="text-base font-bold text-white leading-tight">
              ElevateFSM
            </h1>
            <p className="text-[11px] text-slate-500">
              Extended Finite State Machine · Elevator Simulator
            </p>
          </div>
        </div>

        {/* Status pills */}
        <div className="flex items-center gap-3">
          <StatusPill label="States" value="5" color="brand" />
          <StatusPill label="Inputs" value="4" color="slate" />
          <StatusPill label="Outputs" value="5" color="slate" />
          <StatusPill label="EFSM" value="MEALY" color="brand" />
        </div>

        {/* Math notation */}
        <div className="text-[10px] font-mono text-slate-600 hidden xl:block">
          M = (Q, Σ, O, δ, λ, q₀)
        </div>
      </header>

      {/* ── Main layout ─────────────────────────────────────────────────────── */}
      <main className="flex-1 flex overflow-hidden gap-3 p-3 min-h-0">

        {/* Column 1: Control Panel */}
        <motion.aside
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="glass-panel p-4 flex flex-col overflow-hidden"
          style={{ width: '240px', flexShrink: 0 }}
        >
          <ControlPanel />
        </motion.aside>

        {/* Column 2: Elevator Shaft + Cabin Panel */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="glass-panel p-4 flex flex-col items-center justify-center gap-6"
          style={{ width: '260px', flexShrink: 0 }}
        >
          <div className="flex items-start gap-4">
            <ElevatorShaft />
            <CabinPanel />
          </div>
        </motion.section>

        {/* Column 3: FSM Graph + Transition Log */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="flex-1 flex flex-col gap-3 min-w-0 overflow-hidden"
        >
          {/* FSM Graph */}
          <div className="glass-panel flex-1 p-2 min-h-0 overflow-hidden">
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-2 pt-1 mb-1">
              EFSM State Graph · δ: Q × Σ → Q
            </div>
            <div className="h-[calc(100%-24px)]">
              <FSMGraph />
            </div>
          </div>

          {/* Transition Log */}
          <div className="glass-panel p-4 overflow-hidden" style={{ height: '220px' }}>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-2">
              Transition Audit Log · λ: Q × Σ → O
            </div>
            <div className="h-[calc(100%-20px)] overflow-hidden">
              <TransitionLog />
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// StatusPill
// ---------------------------------------------------------------------------
function StatusPill({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: 'brand' | 'slate';
}) {
  return (
    <div
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs ${
        color === 'brand'
          ? 'bg-brand-900/40 border-brand-500/30 text-brand-300'
          : 'bg-surface-700 border-white/5 text-slate-400'
      }`}
    >
      <span className="text-[10px] opacity-60">{label}:</span>
      <span className="font-mono font-bold">{value}</span>
    </div>
  );
}
