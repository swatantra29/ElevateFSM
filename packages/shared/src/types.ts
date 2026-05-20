// =============================================================================
// ElevateFSM – Core Type Definitions
// Mealy Machine: M = (Q, Σ, O, δ, λ, q0)
// =============================================================================

/** States Q */
export type ElevatorState =
  | 'F1'
  | 'F2'
  | 'F3'
  | 'MOVING_UP'
  | 'MOVING_DOWN';

/** All floor states */
export const FLOOR_STATES: ElevatorState[] = ['F1', 'F2', 'F3'];

/** Input Alphabet Σ */
export type ElevatorInput =
  | 'REQ_1'
  | 'REQ_2'
  | 'REQ_3'
  | 'SENSOR_ARRIVED';

/** Output Alphabet O */
export type ElevatorOutput =
  | 'OPEN_DOOR'
  | 'CLOSE_DOOR'
  | 'MOTOR_UP'
  | 'MOTOR_DOWN'
  | 'IDLE';

/** Direction context for EFSM memory */
export type Direction = 'UP' | 'DOWN' | 'IDLE';

/** Floor number (1-indexed) */
export type Floor = 1 | 2 | 3;

/** Single EFSM transition record */
export interface TransitionRecord {
  step: number;
  fromState: ElevatorState;
  input: ElevatorInput;
  toState: ElevatorState;
  outputs: ElevatorOutput[];
  /** Current physical floor after this transition */
  currentFloor: Floor;
  /** Pending request queue at time of transition */
  pendingQueue: Floor[];
  /** Duration hint for frontend animation (ms) */
  animationDurationMs: number;
  /** Human-readable log entry */
  logEntry: string;
}

/** Complete simulation trace from the EFSM */
export interface SimulationTrace {
  inputSequence: ElevatorInput[];
  transitions: TransitionRecord[];
  finalState: ElevatorState;
  finalFloor: Floor;
}

/** EFSM extended state (memory beyond pure FSM) */
export interface EFSMContext {
  state: ElevatorState;
  currentFloor: Floor;
  pendingQueue: Floor[];
  direction: Direction;
}

/** API request payload */
export interface SimulateRequest {
  requests: Floor[];
  /** Optional starting floor, defaults to 1 */
  startFloor?: Floor;
}

/** API response payload */
export interface SimulateResponse {
  success: boolean;
  trace: SimulationTrace;
  error?: string;
}
