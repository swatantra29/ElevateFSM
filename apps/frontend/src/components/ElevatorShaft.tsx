// =============================================================================
// ElevatorShaft – Realistic elevator shaft with animated cabin
// Uses Framer Motion for smooth floor-to-floor translation
// =============================================================================

import { motion, AnimatePresence } from 'framer-motion';
import { useElevatorStore } from '../store/elevatorStore';
import type { Floor } from '@elevate-fsm/shared';

const FLOORS: Floor[] = [3, 2, 1];
const FLOOR_HEIGHT_PX = 110; // height of each floor cell in px

// Map floor number to cabin Y offset (from bottom, 0 = F1)
function floorToY(floor: Floor): number {
  // Floor 1 = bottom (max Y), Floor 3 = top (min Y)
  return (floor - 1) * FLOOR_HEIGHT_PX;
}

const FLOOR_LABELS: Record<Floor, string> = { 1: 'G', 2: '1', 3: '2' };
const FLOOR_NAMES: Record<Floor, string> = {
  1: 'Ground',
  2: 'First',
  3: 'Second',
};

export default function ElevatorShaft() {
  const { displayFloor, displayState, doorOpen, isMoving, pendingRequests } =
    useElevatorStore();

  const cabinY = floorToY(displayFloor);
  const shaftHeight = FLOORS.length * FLOOR_HEIGHT_PX;

  return (
    <div className="flex flex-col items-center gap-4 h-full">
      {/* Title */}
      <div className="flex items-center gap-2 text-slate-300 text-sm font-semibold">
        <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
        ELEVATOR SHAFT
      </div>

      {/* Status badge */}
      <div className="flex gap-2 flex-wrap justify-center">
        <span
          className={`state-badge ${
            isMoving
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              : doorOpen
                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                : 'bg-brand-500/20 text-brand-300 border border-brand-500/30'
          }`}
        >
          {displayState}
        </span>
        <span className="state-badge bg-surface-600 text-slate-400 border border-white/5">
          F{displayFloor}
        </span>
      </div>

      {/* Shaft visual */}
      <div className="relative flex gap-3">
        {/* Floor labels */}
        <div
          className="flex flex-col-reverse"
          style={{ height: `${shaftHeight}px` }}
        >
          {FLOORS.slice()
            .reverse()
            .map((floor) => (
              <div
                key={floor}
                className="flex items-center justify-end pr-2"
                style={{ height: `${FLOOR_HEIGHT_PX}px` }}
              >
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-400">
                    F{FLOOR_LABELS[floor]}
                  </div>
                  <div className="text-[10px] text-slate-600">
                    {FLOOR_NAMES[floor]}
                  </div>
                  {pendingRequests.includes(floor) && (
                    <div className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-400 ml-auto animate-pulse" />
                  )}
                </div>
              </div>
            ))}
        </div>

        {/* Main shaft */}
        <div
          className="relative bg-surface-700/40 border border-white/8 rounded-lg overflow-hidden"
          style={{ width: '88px', height: `${shaftHeight}px` }}
        >
          {/* Floor dividers */}
          {FLOORS.map((floor, i) => (
            <div
              key={floor}
              className="absolute left-0 right-0 border-t border-white/5"
              style={{ top: `${i * FLOOR_HEIGHT_PX}px` }}
            >
              {/* Floor indicator light */}
              <div
                className={`absolute right-1 top-1 w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                  displayFloor === FLOORS[i]
                    ? 'bg-brand-400'
                    : 'bg-surface-500'
                }`}
              />
            </div>
          ))}

          {/* Guide rail */}
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-surface-500/60" />

          {/* Elevator cabin */}
          <motion.div
            className="absolute left-2 right-2"
            style={{ bottom: `${cabinY + 6}px`, height: `${FLOOR_HEIGHT_PX - 18}px` }}
            animate={{ bottom: `${cabinY + 6}px` }}
            transition={{
              type: 'spring',
              stiffness: 60,
              damping: 18,
              mass: 1.2,
            }}
          >
            {/* Cabin body */}
            <div
              className={`relative w-full h-full rounded-md border-2 transition-colors duration-300 overflow-hidden ${
                isMoving
                  ? 'border-amber-400/70 bg-amber-900/20'
                  : doorOpen
                    ? 'border-green-400/70 bg-green-900/20'
                    : 'border-brand-500/70 bg-brand-900/20'
              }`}
            >
              {/* Cabin top stripe */}
              <div
                className={`absolute top-0 left-0 right-0 h-1 transition-colors duration-300 ${
                  isMoving
                    ? 'bg-amber-400/60'
                    : doorOpen
                      ? 'bg-green-400/60'
                      : 'bg-brand-500/60'
                }`}
              />

              {/* Door animation */}
              <div className="absolute inset-0 flex">
                <motion.div
                  className="h-full bg-surface-600/80 border-r border-white/10"
                  animate={{ width: doorOpen ? '0%' : '50%' }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                />
                <motion.div
                  className="h-full bg-surface-600/80 border-l border-white/10 ml-auto"
                  animate={{ width: doorOpen ? '0%' : '50%' }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                />
              </div>

              {/* Movement indicator */}
              <AnimatePresence>
                {isMoving && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center text-amber-300 text-lg"
                  >
                    {displayState === 'MOVING_UP' ? '↑' : '↓'}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Open door indicator */}
              <AnimatePresence>
                {doorOpen && !isMoving && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    className="absolute inset-0 flex items-center justify-center text-green-300 text-base"
                  >
                    ✓
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pulley wheel */}
            <motion.div
              className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border border-slate-500 bg-surface-600 flex items-center justify-center"
              animate={{ rotate: isMoving ? 360 : 0 }}
              transition={{
                repeat: isMoving ? Infinity : 0,
                duration: 0.8,
                ease: 'linear',
              }}
            >
              <div className="w-1 h-1 rounded-full bg-slate-400" />
            </motion.div>
          </motion.div>
        </div>

        {/* Call buttons */}
        <div
          className="flex flex-col-reverse"
          style={{ height: `${shaftHeight}px` }}
        >
          {FLOORS.slice()
            .reverse()
            .map((floor) => (
              <FloorCallPanel key={floor} floor={floor} />
            ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-3 text-[10px] text-slate-500">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded border border-brand-500/70 bg-brand-900/20" />
          Idle
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded border border-amber-400/70 bg-amber-900/20" />
          Moving
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded border border-green-400/70 bg-green-900/20" />
          Door open
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// FloorCallPanel – external up/down buttons per floor
// ---------------------------------------------------------------------------

function FloorCallPanel({ floor }: { floor: Floor }) {
  const { addRequest, pendingRequests } = useElevatorStore();
  const isPending = pendingRequests.includes(floor);

  return (
    <div
      className="flex items-center gap-1.5 px-1"
      style={{ height: `${FLOOR_HEIGHT_PX}px` }}
    >
      <div className="flex flex-col gap-1">
        {floor < 3 && (
          <button
            className={`w-6 h-6 rounded text-xs font-bold transition-all duration-200 border ${
              isPending
                ? 'bg-brand-600/40 border-brand-500 text-brand-300'
                : 'bg-surface-600 border-white/10 text-slate-400 hover:border-brand-500/50 hover:text-brand-300'
            }`}
            onClick={() => addRequest(floor)}
            title={`Call elevator to Floor ${floor} (going up)`}
          >
            ▲
          </button>
        )}
        {floor > 1 && (
          <button
            className={`w-6 h-6 rounded text-xs font-bold transition-all duration-200 border ${
              isPending
                ? 'bg-brand-600/40 border-brand-500 text-brand-300'
                : 'bg-surface-600 border-white/10 text-slate-400 hover:border-brand-500/50 hover:text-brand-300'
            }`}
            onClick={() => addRequest(floor)}
            title={`Call elevator to Floor ${floor} (going down)`}
          >
            ▼
          </button>
        )}
      </div>
    </div>
  );
}
