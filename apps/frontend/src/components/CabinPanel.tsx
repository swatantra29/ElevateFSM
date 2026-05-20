// =============================================================================
// CabinPanel – Internal elevator cabin button panel (floors 1-3)
// =============================================================================

import { motion } from 'framer-motion';
import { useElevatorStore } from '../store/elevatorStore';
import type { Floor } from '@elevate-fsm/shared';

const FLOORS: Floor[] = [3, 2, 1];

export default function CabinPanel() {
  const { displayFloor, pendingRequests, addRequest } = useElevatorStore();

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
        Cabin Panel
      </p>

      {/* Floor buttons arranged in a column */}
      <div className="flex flex-col gap-2 bg-surface-700/50 rounded-2xl p-3 border border-white/5">
        {FLOORS.map((floor) => {
          const isActive = displayFloor === floor;
          const isPending = pendingRequests.includes(floor);

          return (
            <motion.button
              key={floor}
              onClick={() => addRequest(floor)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.9 }}
              className={`
                w-11 h-11 rounded-xl font-bold text-sm border-2 transition-all duration-200
                flex items-center justify-center relative overflow-hidden
                ${
                  isActive
                    ? 'bg-brand-600/50 border-brand-400 text-brand-200 shadow-lg'
                    : isPending
                      ? 'bg-amber-900/30 border-amber-500/60 text-amber-300'
                      : 'bg-surface-600 border-white/10 text-slate-400 hover:border-brand-500/50 hover:text-slate-200'
                }
              `}
              title={`Request floor ${floor}`}
            >
              {/* Glow ring for active */}
              {isActive && (
                <motion.div
                  className="absolute inset-0 rounded-xl"
                  animate={{ opacity: [0.3, 0.8, 0.3] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  style={{ background: 'radial-gradient(circle, #4c6ef555 0%, transparent 70%)' }}
                />
              )}
              <span className="relative z-10">{floor}</span>
              {isPending && !isActive && (
                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              )}
            </motion.button>
          );
        })}
      </div>

      <p className="text-[9px] text-slate-600 text-center">
        Click to queue
        <br />a floor request
      </p>
    </div>
  );
}
