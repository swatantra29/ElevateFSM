# ElevateFSM: N-Floor Elevator State Simulator
## Theory of Computation — Project Report

**Course:** Theory of Computation  
**Project Title:** ElevateFSM — Extended Finite State Machine Elevator Simulator  
**Technology Stack:** TypeScript, React, Node.js, Express  
**Date:** May 2026

---

---

# First Page

| Field | Details |
|---|---|
| **Project Name** | ElevateFSM: N-Floor Elevator State Simulator |
| **Subject** | Theory of Computation (TOC) |
| **Model Used** | Extended Finite State Machine (EFSM) — Mealy Machine |
| **Team Members** | *(Fill in your names here)* |
| **Submission Date** | *(Fill in date)* |
| **Instructor** | *(Fill in instructor name)* |

---

---

## Table of Contents

1. Problem Statement
2. Use Case Description
3. Language
4. Regular Expression
5. Grammar
6. Accepted Strings
7. Unaccepted Strings
8. State Transition Diagram

---

---

## 1. Problem Statement

### 1.1 Background

Elevators are a ubiquitous safety-critical system whose control logic must be deterministic, predictable, and formally verifiable. Traditional elevator controllers are implemented as ad-hoc state machines embedded in firmware, making them difficult to reason about, test, or formally analyze.

The Theory of Computation provides a rigorous mathematical framework — the **Finite State Machine (FSM)** — to model such systems. An FSM captures control logic as a set of states, input symbols, and transition rules, making the system's behavior formally provable.

### 1.2 The Problem

Design and implement a simulator for a **3-floor elevator control system** modeled as a deterministic **Mealy Machine**. The system must:

1. Accept a sequence of floor requests as input
2. Determine the correct sequence of motor and door commands (outputs)
3. Transition through well-defined states deterministically
4. Handle multiple concurrent floor requests without losing any request
5. Visually demonstrate the execution trace in real time

### 1.3 Core Challenges

**Challenge 1 — FSM Memory Limitation:**  
A pure FSM has no memory beyond its current state. If the elevator is traveling to Floor 3 and a user on Floor 2 presses the call button, a basic FSM cannot remember that intermediate request — it will be silently dropped.

**Mitigation:** Upgrade to an **Extended Finite State Machine (EFSM)** by introducing a `pendingQueue: Floor[]` in the state context. The transition function evaluates both the current state and the queue, implementing a SCAN/LOOK disk-scheduling analog for fair request servicing.

**Challenge 2 — Temporal Desynchronization:**  
FSM transitions are instantaneous mathematically. A backend resolves the full trace in milliseconds, but a frontend animating elevator movement needs hundreds of milliseconds per floor. Naïve real-time polling creates race conditions where the UI lags behind the logical state.

**Mitigation:** The backend compiles the complete trace up-front, annotating each step with `animationDurationMs`. The frontend's `useSimulationPlayer` hook consumes steps sequentially using `setTimeout`, decoupling animation from backend execution entirely.

---

---

## 2. Use Case Description

### 2.1 System Overview

ElevateFSM simulates the complete lifecycle of an elevator responding to floor requests in a 3-floor building. Users interact with two types of controls:

- **External call buttons** — mounted on each floor landing (▲ Up / ▼ Down)
- **Internal cabin buttons** — mounted inside the elevator cabin (floors 1, 2, 3)

### 2.2 Primary Use Cases

---

#### UC-01: Single Floor Request

**Actor:** Building occupant  
**Precondition:** Elevator is idle at Floor 1  
**Trigger:** User presses button for Floor 3  
**Main Flow:**
1. System receives `REQ_3` input in state `F1`
2. EFSM outputs `CLOSE_DOOR`, then `MOTOR_UP`
3. Elevator transitions to `MOVING_UP`
4. `SENSOR_ARRIVED` fires at Floor 2 (pass-through) → continues `MOTOR_UP`
5. `SENSOR_ARRIVED` fires at Floor 3 → transitions to `F3`, outputs `OPEN_DOOR`
6. Elevator is now idle at Floor 3

**Trace:** `F1 -[REQ_3]→ MOVING_UP -[SENSOR]→ MOVING_UP -[SENSOR]→ F3`

---

#### UC-02: Multiple Concurrent Requests (EFSM Queue)

**Actor:** Multiple building occupants  
**Precondition:** Elevator is idle at Floor 1  
**Trigger:** User submits requests `[REQ_3, REQ_2]` simultaneously  
**Main Flow:**
1. `REQ_3` is processed → elevator starts moving up, `REQ_3` enters the queue
2. `REQ_2` is added to the queue while elevator is `MOVING_UP`
3. EFSM sorts queue using SCAN: [3, 2] (service upward targets first)
4. Elevator passes Floor 2 (`SENSOR_ARRIVED`) → not in queue yet at this point, continues
5. Arrives at Floor 3 → `OPEN_DOOR`, removes 3 from queue
6. Queue still contains [2] → `CLOSE_DOOR`, `MOTOR_DOWN`
7. Arrives at Floor 2 → `OPEN_DOOR`, queue empty

**Key behavior:** No request is dropped. The EFSM remembers all pending requests.

---

#### UC-03: Idle Request (Already at Target Floor)

**Actor:** Building occupant  
**Precondition:** Elevator is at Floor 2  
**Trigger:** User presses Floor 2 button  
**Main Flow:**
1. System receives `REQ_2` in state `F2`
2. EFSM detects `targetFloor == currentFloor`
3. Immediately outputs `OPEN_DOOR`, stays in state `F2`

---

#### UC-04: Step-Through Simulation (Educational Use Case)

**Actor:** Student / Instructor  
**Precondition:** Simulation trace has been loaded  
**Main Flow:**
1. User clicks "Step ▶" repeatedly
2. Each click advances one transition step
3. FSM Graph highlights the new active state node
4. Elevator Shaft cabin moves to new floor
5. Transition Log appends the step's record

---

### 2.3 System Boundaries

| In Scope | Out of Scope |
|---|---|
| 3-floor elevator simulation | More than 3 floors |
| Request queuing (EFSM) | Physical hardware interface |
| Visual state machine graph | Real-time sensor input |
| Playback speed control | Multi-elevator systems |
| REST API for trace generation | User authentication |

---

---

## 3. Language

### 3.1 Definition

In the context of formal language theory, the **language L** of this system is the set of all input strings over the alphabet **Σ** that the EFSM accepts and processes to produce a valid, deterministic output trace.

**Input Alphabet:**
```
Σ = { REQ_1, REQ_2, REQ_3, SENSOR_ARRIVED }
```

For the purpose of formal language analysis, we denote the input symbols as:
```
a = REQ_1       (request Floor 1)
b = REQ_2       (request Floor 2)
c = REQ_3       (request Floor 3)
s = SENSOR_ARRIVED
```

### 3.2 Language L

The language L consists of all strings over Σ* that represent **valid sequences of floor requests** (REQ tokens only, since SENSOR_ARRIVED events are auto-injected by the engine).

```
L = { w ∈ {a, b, c}+ | w is a non-empty sequence of floor requests of length ≤ 20 }
```

More formally, at the **user input level** (before SENSOR injection):

```
L = { w ∈ {REQ_1, REQ_2, REQ_3}* | 1 ≤ |w| ≤ 20 }
```

### 3.3 Full Execution Trace Language

When including auto-injected SENSOR_ARRIVED tokens, the complete execution trace string follows this pattern for a single request:

```
L_trace = { REQ_x · s^k · ... | x ∈ {1,2,3}, k = number of floors traversed }
```

For example, requesting Floor 3 from Floor 1 produces the trace string:
```
REQ_3 · SENSOR_ARRIVED · SENSOR_ARRIVED
```
(two sensor events for two floor transitions: F1→F2→F3)

### 3.4 Alphabet Properties

| Symbol | Type | Auto-generated? |
|---|---|---|
| `REQ_1` | User input | No |
| `REQ_2` | User input | No |
| `REQ_3` | User input | No |
| `SENSOR_ARRIVED` | System event | Yes (by EFSM engine) |

---

---

## 4. Regular Expression

### 4.1 User Input Regular Expression

At the user-facing input level, valid request sequences are described by:

```
R_input = (REQ_1 | REQ_2 | REQ_3)+
```

Using single-letter notation (`a`=REQ_1, `b`=REQ_2, `c`=REQ_3):

```
R_input = (a | b | c)+
```

This denotes: **one or more** floor requests, in any order, with repetition allowed.

---

### 4.2 Single-Request Execution Trace Regular Expression

For a single REQ from Floor 1, the full execution trace (including injected SENSOR events) is:

**REQ_1 from F1** (already there):
```
R_1 = a
```
*(zero sensor events — door opens immediately)*

**REQ_2 from F1** (1 floor up):
```
R_2 = b · s
```

**REQ_3 from F1** (2 floors up):
```
R_3 = c · s · s
```

**General pattern from Floor 1:**
```
R_from_F1 = a | (b · s) | (c · s · s)
```

---

### 4.3 General Multi-Request Regular Expression

For a sequence of n requests (with sensor events auto-injected between movements), the complete trace language is generated by the pattern:

```
R_full = ( REQ_x · s* )+
```

Where `s*` denotes zero or more SENSOR_ARRIVED events injected as the elevator moves between floors.

In shorthand:
```
R_full = ((a|b|c) · s*)+
```

**Interpretation:**
- Each user request token is followed by zero or more sensor events
- Zero sensors: request at current floor (door opens immediately)
- One sensor: one floor traversal
- Two sensors: two floor traversals (e.g., F1 → F3)

---

### 4.4 Output Regular Expression

The output produced for each complete request cycle follows:

```
R_output = (OPEN_DOOR) 
         | (CLOSE_DOOR · (MOTOR_UP | MOTOR_DOWN) · MOTOR_UP* · OPEN_DOOR)
```

Or in shorthand (O=OPEN_DOOR, C=CLOSE_DOOR, U=MOTOR_UP, D=MOTOR_DOWN):

```
R_output = O | (C · (U|D) · (U|D)* · O)
```

---

---

## 5. Grammar

### 5.1 Context-Free Grammar for Input Sequences

The language of valid user input sequences is **regular** (a special case of context-free). The grammar G = (V, T, P, S) is defined as:

**Variables (V):**
```
V = { S, REQUEST }
```

**Terminals (T):**
```
T = { REQ_1, REQ_2, REQ_3 }
```

**Productions (P):**
```
S        → REQUEST S
S        → REQUEST
REQUEST  → REQ_1
REQUEST  → REQ_2
REQUEST  → REQ_3
```

**Start Symbol:** `S`

---

### 5.2 Grammar for Full Execution Traces

Including SENSOR_ARRIVED events, the grammar for full trace strings is:

**Variables:** `{ Trace, Step, SensorSeq }`  
**Terminals:** `{ REQ_1, REQ_2, REQ_3, SENSOR_ARRIVED }`

**Productions:**
```
Trace      → Step Trace
Trace      → Step
Step       → REQ_1 SensorSeq
Step       → REQ_2 SensorSeq
Step       → REQ_3 SensorSeq
SensorSeq  → SENSOR_ARRIVED SensorSeq
SensorSeq  → ε
```

**Derivation example** (REQ_3 from F1, then REQ_2):
```
Trace
→ Step Trace
→ REQ_3 SensorSeq Trace
→ REQ_3 SENSOR_ARRIVED SensorSeq Trace
→ REQ_3 SENSOR_ARRIVED SENSOR_ARRIVED SensorSeq Trace
→ REQ_3 SENSOR_ARRIVED SENSOR_ARRIVED ε Trace
→ REQ_3 SENSOR_ARRIVED SENSOR_ARRIVED Step
→ REQ_3 SENSOR_ARRIVED SENSOR_ARRIVED REQ_2 SensorSeq
→ REQ_3 SENSOR_ARRIVED SENSOR_ARRIVED REQ_2 SENSOR_ARRIVED ε
= REQ_3 · s · s · REQ_2 · s
```

---

### 5.3 Grammar for Output Strings

**Variables:** `{ OutputSeq, Cycle, Movement }`  
**Terminals:** `{ OPEN_DOOR, CLOSE_DOOR, MOTOR_UP, MOTOR_DOWN }`

**Productions:**
```
OutputSeq  → Cycle OutputSeq
OutputSeq  → Cycle
Cycle      → OPEN_DOOR
Cycle      → CLOSE_DOOR Movement OPEN_DOOR
Movement   → MOTOR_UP Movement
Movement   → MOTOR_DOWN Movement
Movement   → MOTOR_UP
Movement   → MOTOR_DOWN
```

---

---

## 6. Accepted Strings

Accepted strings are input sequences that the EFSM can process starting from the initial state `q₀ = F1`. Below are detailed examples with full execution traces.

---

### Example 1: `REQ_2`
**Input:** Single request for Floor 2 from Floor 1  
**Trace:**

| Step | From State | Input | To State | Outputs |
|---|---|---|---|---|
| 0 | F1 | REQ_2 | MOVING_UP | CLOSE_DOOR, MOTOR_UP |
| 1 | MOVING_UP | SENSOR_ARRIVED | F2 | OPEN_DOOR |

**Final State:** `F2` ✅  
**Result:** Elevator moves from Ground to First floor, door opens.

---

### Example 2: `REQ_3`
**Input:** Single request for Floor 3 from Floor 1  
**Trace:**

| Step | From State | Input | To State | Outputs | Floor |
|---|---|---|---|---|---|
| 0 | F1 | REQ_3 | MOVING_UP | CLOSE_DOOR, MOTOR_UP | F1 |
| 1 | MOVING_UP | SENSOR_ARRIVED | MOVING_UP | MOTOR_UP | F2 |
| 2 | MOVING_UP | SENSOR_ARRIVED | F3 | OPEN_DOOR | F3 |

**Final State:** `F3` ✅  
**Result:** Elevator traverses two floors, passes F2, opens door at F3.

---

### Example 3: `REQ_1` (at current floor)
**Input:** Request for Floor 1 while already at Floor 1  
**Trace:**

| Step | From State | Input | To State | Outputs |
|---|---|---|---|---|
| 0 | F1 | REQ_1 | F1 | OPEN_DOOR |

**Final State:** `F1` ✅  
**Result:** Already at destination — door opens immediately, no movement.

---

### Example 4: `REQ_3, REQ_2` (multi-request with EFSM queue)
**Input:** Two requests submitted — Floor 3, then Floor 2  
**Trace:**

| Step | From State | Input | To State | Outputs | Queue |
|---|---|---|---|---|---|
| 0 | F1 | REQ_3 | MOVING_UP | CLOSE_DOOR, MOTOR_UP | [3] |
| 1 | MOVING_UP | REQ_2 | MOVING_UP | IDLE | [3, 2] |
| 2 | MOVING_UP | SENSOR_ARRIVED | MOVING_UP | MOTOR_UP | [3, 2] |
| 3 | MOVING_UP | SENSOR_ARRIVED | F3 | OPEN_DOOR | [2] |
| 4 | F3 | — | MOVING_DOWN | CLOSE_DOOR, MOTOR_DOWN | [2] |
| 5 | MOVING_DOWN | SENSOR_ARRIVED | F2 | OPEN_DOOR | [] |

**Final State:** `F2` ✅  
**Result:** Both requests serviced in order; no request dropped.

---

### Example 5: `REQ_1, REQ_2, REQ_3` (all floors from F1)
**Final State:** `F3` ✅  
**Summary:** Elevator opens door at F1 (already there), then moves up to F2, then F3.

---

### Example 6: `REQ_3, REQ_1` (full traverse down)
**Final State:** `F1` ✅  
**Summary:** Elevator goes to F3, then descends all the way to F1.

---

---

## 7. Unaccepted Strings

The EFSM **rejects or handles as invalid** the following categories of input:

---

### 7.1 Empty Input
**String:** `ε` (empty)  
**Reason:** The API enforces `requests.length >= 1`. An empty request array returns HTTP 400.  
**Error:** `"At least one floor request is required"`

---

### 7.2 Invalid Floor Number
**String:** `REQ_0`, `REQ_4`, `REQ_-1`  
**Reason:** The input alphabet Σ only includes `{REQ_1, REQ_2, REQ_3}`. Floor 0 and Floor 4 are outside the 3-floor building domain.  
**Error:** Zod schema validation rejects values outside `{1, 2, 3}`; returns HTTP 400.

---

### 7.3 Oversized Batch
**String:** 21 or more requests in a single call  
**Reason:** API enforces a maximum batch size of 20 for performance and safety.  
**Error:** `"Maximum 20 floor requests per batch"`

---

### 7.4 MOVING_UP from Floor 3 (Determinism Constraint)
**Scenario:** Internal engine guard prevents the EFSM from emitting `MOTOR_UP` when `currentFloor == 3`.  
**Reason:** `computeDirection(3, x)` where `x ≤ 3` will never return `'UP'`. The engine physically cannot emit `MOVING_UP` from state `F3`.  
**This satisfies the SRS non-functional requirement:** *"The engine must strictly prevent transitioning to MOVING_UP if the current state is F3."*

---

### 7.5 MOVING_DOWN from Floor 1 (Symmetric Constraint)
**Scenario:** Symmetric to above — `MOTOR_DOWN` is never emitted when `currentFloor == 1`.  
**Reason:** `computeDirection(1, x)` where `x ≥ 1` will never return `'DOWN'`.

---

### 7.6 Non-String / Malformed Input
**String:** `{ "requests": "floor2" }` or `{ "requests": [null] }`  
**Reason:** Zod runtime validation rejects non-integer and non-union values.  
**Error:** HTTP 400 with descriptive Zod error message.

---

### 7.7 Summary Table

| Input | Rejection Reason | Layer |
|---|---|---|
| `[]` (empty) | min length 1 | API validation (Zod) |
| `[0]`, `[4]` | outside alphabet Σ | API validation (Zod) |
| 21+ items | batch size limit | API validation (Zod) |
| `MOTOR_UP` from F3 | direction guard | EFSM engine |
| `MOTOR_DOWN` from F1 | direction guard | EFSM engine |
| `null`, `"string"` | type mismatch | API validation (Zod) |

---

---

## 8. State Transition Diagram

### 8.1 Formal Transition Table

The complete transition function **δ: Q × Σ → Q** and output function **λ: Q × Σ → O**:

| Current State (Q) | Input (Σ) | Next State (Q′) | Output (O) |
|---|---|---|---|
| F1 | REQ_1 | F1 | OPEN_DOOR |
| F1 | REQ_2 | MOVING_UP | CLOSE_DOOR, MOTOR_UP |
| F1 | REQ_3 | MOVING_UP | CLOSE_DOOR, MOTOR_UP |
| F2 | REQ_1 | MOVING_DOWN | CLOSE_DOOR, MOTOR_DOWN |
| F2 | REQ_2 | F2 | OPEN_DOOR |
| F2 | REQ_3 | MOVING_UP | CLOSE_DOOR, MOTOR_UP |
| F3 | REQ_1 | MOVING_DOWN | CLOSE_DOOR, MOTOR_DOWN |
| F3 | REQ_2 | MOVING_DOWN | CLOSE_DOOR, MOTOR_DOWN |
| F3 | REQ_3 | F3 | OPEN_DOOR |
| MOVING_UP | SENSOR_ARRIVED (at F2, not target) | MOVING_UP | MOTOR_UP |
| MOVING_UP | SENSOR_ARRIVED (at F2, is target) | F2 | OPEN_DOOR |
| MOVING_UP | SENSOR_ARRIVED (at F3, is target) | F3 | OPEN_DOOR |
| MOVING_DOWN | SENSOR_ARRIVED (at F2, not target) | MOVING_DOWN | MOTOR_DOWN |
| MOVING_DOWN | SENSOR_ARRIVED (at F2, is target) | F2 | OPEN_DOOR |
| MOVING_DOWN | SENSOR_ARRIVED (at F1, is target) | F1 | OPEN_DOOR |
| MOVING_UP | REQ_x | MOVING_UP | IDLE (enqueue only) |
| MOVING_DOWN | REQ_x | MOVING_DOWN | IDLE (enqueue only) |

---

### 8.2 State Transition Diagram — Application Screenshot

> 📸 **[INSERT SCREENSHOT HERE]**  
> *Capture the FSM State Graph panel from the ElevateFSM application showing all 5 nodes (F1, F2, F3, MOVING_UP, MOVING_DOWN) and their connecting edges.*  
> *Suggested: Run a simulation with requests [1, 3, 2] and screenshot the graph mid-execution with an active node highlighted.*

---

### 8.3 Textual Diagram (ASCII)

```
                    ┌─────────────────────────────┐
         REQ_3 ─▶   │                             │  ◀─ REQ_2
     REQ_2 ─▶       │          MOVING_UP          │
                    │   (outputs: MOTOR_UP)        │
                    └────────────┬────────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │ SENSOR(F2=target)│                  │ SENSOR(F3=target)
              ▼                  │                  ▼
    ┌─────────────────┐          │       ┌─────────────────┐
    │       F2        │          │       │       F3        │
    │ (OPEN_DOOR)     │          │       │ (OPEN_DOOR)     │
    └────────┬────────┘          │       └────────┬────────┘
             │                   │                │
      REQ_1  │                   │         REQ_1  │
      REQ_3  │     ┌─────────────┴─────┐   REQ_2  │
             ▼     │       F1          │          ▼
    ┌──────────────────────────────────────────────┐
    │               MOVING_DOWN                   │
    │            (outputs: MOTOR_DOWN)             │
    └──────────────────────────────────────────────┘
                             │
              ┌──────────────┼──────────────┐
              │ SENSOR(F2)   │              │ SENSOR(F1)
              ▼              │              ▼
    ┌──────────────┐         │    ┌──────────────┐
    │      F2      │         │    │      F1      │
    │  (OPEN_DOOR) │         │    │  (OPEN_DOOR) │
    └──────────────┘    ┌────┴────┐└─────────────┘
                        │   F1   │
                        │ (q₀)   │ ← Initial State
                        └────────┘
```

---

### 8.4 Full Application UI — Screenshot

> 📸 **[INSERT FULL APPLICATION SCREENSHOT HERE]**  
> *Capture the complete ElevateFSM interface at http://localhost:5173 showing:*  
> - *Left panel: Control Panel with a loaded request sequence*  
> - *Center panel: Elevator Shaft with cabin at a non-ground floor*  
> - *Right panel: FSM Graph + Transition Audit Log*

---

### 8.5 Elevator Shaft Animation — Screenshot

> 📸 **[INSERT ELEVATOR SHAFT SCREENSHOT HERE]**  
> *Capture the Elevator Shaft component with the cabin mid-movement (amber border) or with the door open (green border). The cabin should be visible at Floor 2 or Floor 3.*

---

### 8.6 Transition Audit Log — Screenshot

> 📸 **[INSERT TRANSITION LOG SCREENSHOT HERE]**  
> *Capture the Transition Audit Log panel showing at least 4–5 steps of a simulation run (e.g., requests [3, 2, 1] from Floor 1). The active step should be highlighted in blue.*

---

### 8.7 Terminal Output Log — Screenshot

> 📸 **[INSERT TERMINAL SCREENSHOT HERE]**  
> *Capture the backend terminal output showing the colored ANSI transition log for a simulation run. The log shows `[EFSM]` prefixed lines with each step's state transitions.*

---

---

## Appendix A: EFSM Context Structure

```typescript
interface EFSMContext {
  state: ElevatorState;      // Current FSM state
  currentFloor: Floor;       // Physical floor (1 | 2 | 3)
  pendingQueue: Floor[];     // EFSM extension: pending request list
  direction: Direction;      // 'UP' | 'DOWN' | 'IDLE'
}
```

## Appendix B: Complete Type Definitions

```typescript
// States Q
type ElevatorState = 'F1' | 'F2' | 'F3' | 'MOVING_UP' | 'MOVING_DOWN';

// Inputs Σ
type ElevatorInput = 'REQ_1' | 'REQ_2' | 'REQ_3' | 'SENSOR_ARRIVED';

// Outputs O
type ElevatorOutput = 'OPEN_DOOR' | 'CLOSE_DOOR' | 'MOTOR_UP' | 'MOTOR_DOWN' | 'IDLE';
```

## Appendix C: API Quick Reference

```
POST http://localhost:3001/api/simulate
Content-Type: application/json

{ "requests": [3, 2, 1], "startFloor": 1 }
```

---

*End of Report*
