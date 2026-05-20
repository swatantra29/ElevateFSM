// =============================================================================
// ElevateFSM – Extended Finite State Machine Engine
// Mathematically pure: no DOM, no HTTP, no side effects.
// The transition function δ and output function λ are implemented here.
// =============================================================================

import type {
  ElevatorState,
  ElevatorInput,
  ElevatorOutput,
  EFSMContext,
  Floor,
  Direction,
  TransitionRecord,
  SimulationTrace,
} from './types.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FLOOR_NUMBER: Record<'F1' | 'F2' | 'F3', Floor> = {
  F1: 1,
  F2: 2,
  F3: 3,
};

const FLOOR_STATE: Record<Floor, 'F1' | 'F2' | 'F3'> = {
  1: 'F1',
  2: 'F2',
  3: 'F3',
};

/** Animation durations (ms) per output type */
const ANIM_DURATION: Record<ElevatorOutput, number> = {
  MOTOR_UP: 1500,
  MOTOR_DOWN: 1500,
  OPEN_DOOR: 800,
  CLOSE_DOOR: 600,
  IDLE: 400,
};

// ---------------------------------------------------------------------------
// Pure helper: compute direction from current floor to target floor
// ---------------------------------------------------------------------------

function computeDirection(from: Floor, to: Floor): Direction {
  if (to > from) return 'UP';
  if (to < from) return 'DOWN';
  return 'IDLE';
}

// ---------------------------------------------------------------------------
// Pure helper: sort the pending queue based on current direction (SCAN/LOOK)
// ---------------------------------------------------------------------------

function sortQueue(
  queue: Floor[],
  currentFloor: Floor,
  direction: Direction,
): Floor[] {
  const unique = [...new Set(queue)].filter((f) => f !== currentFloor);
  if (unique.length === 0) return [];

  const up = unique.filter((f) => f > currentFloor).sort((a, b) => a - b);
  const down = unique.filter((f) => f < currentFloor).sort((a, b) => b - a);

  if (direction === 'UP' || direction === 'IDLE') {
    return [...up, ...down];
  }
  return [...down, ...up];
}

// ---------------------------------------------------------------------------
// Pure helper: determine next physical floor when moving
// ---------------------------------------------------------------------------

function nextFloor(current: Floor, dir: Direction): Floor {
  if (dir === 'UP' && current < 3) return (current + 1) as Floor;
  if (dir === 'DOWN' && current > 1) return (current - 1) as Floor;
  return current;
}

// ---------------------------------------------------------------------------
// Core EFSM transition function δ + output function λ (pure, no side effects)
// Returns: { nextContext, outputs, animationDurationMs }
// ---------------------------------------------------------------------------

interface TransitionResult {
  nextContext: EFSMContext;
  outputs: ElevatorOutput[];
  animationDurationMs: number;
}

function efsmTransition(
  ctx: EFSMContext,
  input: ElevatorInput,
): TransitionResult {
  const { state, currentFloor, pendingQueue, direction } = ctx;

  // -------------------------------------------------------------------------
  // Input: REQ_n – user requests a floor
  // -------------------------------------------------------------------------
  if (input === 'REQ_1' || input === 'REQ_2' || input === 'REQ_3') {
    const targetFloor: Floor =
      input === 'REQ_1' ? 1 : input === 'REQ_2' ? 2 : 3;

    // Already at that floor – open door immediately
    if (state === FLOOR_STATE[currentFloor] && targetFloor === currentFloor) {
      return {
        nextContext: { ...ctx },
        outputs: ['OPEN_DOOR'],
        animationDurationMs: ANIM_DURATION.OPEN_DOOR,
      };
    }

    // Enqueue the request (EFSM memory – no pure FSM can do this)
    const newQueue = pendingQueue.includes(targetFloor)
      ? pendingQueue
      : [...pendingQueue, targetFloor];

    // If already moving, just update queue – don't change state
    if (state === 'MOVING_UP' || state === 'MOVING_DOWN') {
      return {
        nextContext: { ...ctx, pendingQueue: newQueue },
        outputs: ['IDLE'],
        animationDurationMs: ANIM_DURATION.IDLE,
      };
    }

    // At a floor – determine direction and start motor
    const dir = computeDirection(currentFloor, targetFloor);
    const nextState: ElevatorState =
      dir === 'UP' ? 'MOVING_UP' : 'MOVING_DOWN';
    const output: ElevatorOutput = dir === 'UP' ? 'MOTOR_UP' : 'MOTOR_DOWN';

    return {
      nextContext: {
        state: nextState,
        currentFloor,
        pendingQueue: newQueue,
        direction: dir,
      },
      outputs: ['CLOSE_DOOR', output],
      animationDurationMs: ANIM_DURATION.CLOSE_DOOR + ANIM_DURATION[output],
    };
  }

  // -------------------------------------------------------------------------
  // Input: SENSOR_ARRIVED – elevator has physically arrived at next floor
  // -------------------------------------------------------------------------
  if (input === 'SENSOR_ARRIVED') {
    if (state !== 'MOVING_UP' && state !== 'MOVING_DOWN') {
      // Sensor fired while idle – ignore
      return {
        nextContext: { ...ctx },
        outputs: ['IDLE'],
        animationDurationMs: ANIM_DURATION.IDLE,
      };
    }

    const arrivedFloor = nextFloor(currentFloor, direction);

    // Check if arrivedFloor is in the pending queue
    const isTarget = pendingQueue.includes(arrivedFloor);
    const remainingQueue = pendingQueue.filter((f) => f !== arrivedFloor);

    if (isTarget) {
      // Service this floor: open door
      const newDirection: Direction =
        remainingQueue.length > 0
          ? computeDirection(arrivedFloor, remainingQueue[0])
          : 'IDLE';
      const newState: ElevatorState = FLOOR_STATE[arrivedFloor];

      return {
        nextContext: {
          state: newState,
          currentFloor: arrivedFloor,
          pendingQueue: remainingQueue,
          direction: newDirection,
        },
        outputs: ['OPEN_DOOR'],
        animationDurationMs: ANIM_DURATION.OPEN_DOOR,
      };
    } else {
      // Pass through – continue in same direction
      const sortedQueue = sortQueue(remainingQueue.concat(pendingQueue), arrivedFloor, direction);
      const nextDir =
        sortedQueue.length > 0
          ? computeDirection(arrivedFloor, sortedQueue[0])
          : direction;
      const nextMoveState: ElevatorState =
        nextDir === 'UP' ? 'MOVING_UP' : nextDir === 'DOWN' ? 'MOVING_DOWN' : state;
      const motorOut: ElevatorOutput = nextDir === 'UP' ? 'MOTOR_UP' : 'MOTOR_DOWN';

      return {
        nextContext: {
          state: nextMoveState,
          currentFloor: arrivedFloor,
          pendingQueue: sortedQueue,
          direction: nextDir,
        },
        outputs: [motorOut],
        animationDurationMs: ANIM_DURATION[motorOut],
      };
    }
  }

  // Unreachable in strict TS – guards above cover all ElevatorInput values
  const _exhaustive: never = input;
  throw new Error(`Unhandled input: ${_exhaustive}`);
}

// ---------------------------------------------------------------------------
// Public API: run a complete simulation
// ---------------------------------------------------------------------------

/**
 * Executes the EFSM against a sequence of floor requests.
 * Automatically injects SENSOR_ARRIVED events between movements.
 * Returns a complete, deterministic SimulationTrace.
 */
export function runSimulation(
  requestedFloors: Floor[],
  startFloor: Floor = 1,
): SimulationTrace {
  // Build initial context
  let ctx: EFSMContext = {
    state: FLOOR_STATE[startFloor],
    currentFloor: startFloor,
    pendingQueue: [],
    direction: 'IDLE',
  };

  const transitions: TransitionRecord[] = [];
  let step = 0;

  // Helper to record one transition
  const record = (
    fromState: ElevatorState,
    input: ElevatorInput,
    result: TransitionResult,
  ): void => {
    const t: TransitionRecord = {
      step: step++,
      fromState,
      input,
      toState: result.nextContext.state,
      outputs: result.outputs,
      currentFloor: result.nextContext.currentFloor,
      pendingQueue: [...result.nextContext.pendingQueue],
      animationDurationMs: result.animationDurationMs,
      logEntry: buildLogEntry(fromState, input, result),
    };
    transitions.push(t);
    ctx = result.nextContext;
  };

  // Process each requested floor
  for (const floor of requestedFloors) {
    const input: ElevatorInput =
      floor === 1 ? 'REQ_1' : floor === 2 ? 'REQ_2' : 'REQ_3';
    const fromState = ctx.state;
    const result = efsmTransition(ctx, input);
    record(fromState, input, result);

    // Auto-drive: inject SENSOR_ARRIVED until elevator reaches all targets
    let safetyCounter = 0;
    while (
      (ctx.state === 'MOVING_UP' || ctx.state === 'MOVING_DOWN') &&
      safetyCounter++ < 20
    ) {
      const sensorFrom = ctx.state;
      const sensorResult = efsmTransition(ctx, 'SENSOR_ARRIVED');
      record(sensorFrom, 'SENSOR_ARRIVED', sensorResult);
    }
  }

  // Drain remaining queue after all requests processed
  let drainCounter = 0;
  while (
    (ctx.state === 'MOVING_UP' || ctx.state === 'MOVING_DOWN') &&
    drainCounter++ < 20
  ) {
    const drainFrom = ctx.state;
    const drainResult = efsmTransition(ctx, 'SENSOR_ARRIVED');
    record(drainFrom, 'SENSOR_ARRIVED', drainResult);
  }

  return {
    inputSequence: requestedFloors.map((f) =>
      f === 1 ? 'REQ_1' : f === 2 ? 'REQ_2' : 'REQ_3',
    ),
    transitions,
    finalState: ctx.state,
    finalFloor: ctx.currentFloor,
  };
}

// ---------------------------------------------------------------------------
// Log entry formatter
// ---------------------------------------------------------------------------

function buildLogEntry(
  from: ElevatorState,
  input: ElevatorInput,
  result: TransitionResult,
): string {
  const { nextContext, outputs } = result;
  return `${from} --[${input}]--> ${nextContext.state} | outputs: [${outputs.join(', ')}] | floor: F${nextContext.currentFloor} | queue: [${nextContext.pendingQueue.join(',')}]`;
}

// ---------------------------------------------------------------------------
// Re-export types for consumers
// ---------------------------------------------------------------------------
export * from './types.js';
