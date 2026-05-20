# 🏢 ElevateFSM

> **An Extended Finite State Machine (EFSM) Simulator for a 3-Floor Elevator System**  
> Built with TypeScript · React · Vite · Express · Framer Motion · ReactFlow · Zustand · Tailwind CSS

---

## Overview

ElevateFSM models the control logic of a multi-floor elevator as a deterministic **Mealy Machine** — a formal model from the Theory of Computation. Users can submit sequences of floor requests and watch the EFSM execute them step-by-step, with a live elevator shaft animation, an interactive state-transition graph, and a full audit log of every output produced.

The system is implemented as a full-stack **TypeScript monorepo** with a mathematically pure EFSM engine shared between the backend and frontend.

---

## Features

| Feature | Description |
|---|---|
| 🧠 **Pure EFSM Engine** | Deterministic transition function `δ: Q × Σ → Q` and output function `λ: Q × Σ → O`, zero side effects |
| 🔢 **Request Queue (EFSM Extension)** | SCAN/LOOK scheduling — handles multiple concurrent floor requests correctly |
| 🏗️ **Elevator Shaft UI** | Framer Motion spring-physics cabin, sliding doors, spinning pulley wheel |
| 📊 **FSM State Graph** | ReactFlow interactive graph with live active-node highlight and animated transition edges |
| 🎛️ **Simulation Controls** | Play, Pause, Step-forward, Reset, and 5 playback speed presets (0.5× – 3×) |
| 📜 **Transition Audit Log** | Color-coded step-by-step log of every `(state, input) → (next_state, output)` transition |
| ⚡ **Desync Prevention** | Backend compiles transition steps with `animationDurationMs` metadata; frontend consumes them sequentially — no UI/state race conditions |
| 🖥️ **Terminal Logging** | Colored ANSI trace output from backend on every simulation run |

---

## Formal Model

```
M = (Q, Σ, O, δ, λ, q₀)
```

| Component | Values |
|---|---|
| **States Q** | `F1`, `F2`, `F3`, `MOVING_UP`, `MOVING_DOWN` |
| **Inputs Σ** | `REQ_1`, `REQ_2`, `REQ_3`, `SENSOR_ARRIVED` |
| **Outputs O** | `MOTOR_UP`, `MOTOR_DOWN`, `OPEN_DOOR`, `CLOSE_DOOR`, `IDLE` |
| **Initial State q₀** | `F1` (elevator at Ground floor, doors closed) |

---

## Project Structure

```
toc_elevator/
├── package.json                  ← npm workspaces root
├── tsconfig.base.json            ← shared TypeScript config
│
├── packages/
│   └── shared/                   ← @elevate-fsm/shared
│       └── src/
│           ├── types.ts          ← All type unions: ElevatorState, ElevatorInput, ElevatorOutput, etc.
│           ├── efsm.ts           ← Pure EFSM engine: runSimulation()
│           └── index.ts
│
└── apps/
    ├── backend/                  ← Express REST API  (port 3001)
    │   └── src/index.ts
    │
    └── frontend/                 ← React + Vite app  (port 5173)
        └── src/
            ├── App.tsx           ← Root layout
            ├── api/client.ts     ← Typed fetch wrapper
            ├── store/
            │   └── elevatorStore.ts   ← Zustand state
            ├── hooks/
            │   └── useSimulationPlayer.ts  ← Sequential animation queue
            └── components/
                ├── ControlPanel.tsx   ← Request builder + playback
                ├── ElevatorShaft.tsx  ← Animated shaft
                ├── FSMGraph.tsx       ← ReactFlow EFSM graph
                ├── TransitionLog.tsx  ← Audit log
                └── CabinPanel.tsx     ← Internal cabin buttons
```

---

## Getting Started

### Prerequisites

- **Node.js** v18 or later
- **npm** v9 or later

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd toc_elevator

# 2. Install all workspace dependencies
npm install

# 3. Build the shared EFSM engine (required before first run)
npx tsc -p packages/shared/tsconfig.json
```

### Running the App

Open **two terminals** from the project root:

**Terminal 1 — Backend (port 3001)**
```bash
npx tsx apps/backend/src/index.ts
```

**Terminal 2 — Frontend (port 5173)**
```bash
cd apps/frontend
npx vite
```

Then open **http://localhost:5173** in your browser.

---

## API Reference

### `GET /api/health`
Returns server status.

### `POST /api/simulate`

**Request body:**
```json
{
  "requests": [1, 3, 2],
  "startFloor": 1
}
```

- `requests` — Array of floor numbers (1–3), max 20 items
- `startFloor` — Starting floor (optional, defaults to 1)

**Response:**
```json
{
  "success": true,
  "trace": {
    "inputSequence": ["REQ_1", "REQ_3", "REQ_2"],
    "transitions": [
      {
        "step": 0,
        "fromState": "F1",
        "input": "REQ_1",
        "toState": "F1",
        "outputs": ["OPEN_DOOR"],
        "currentFloor": 1,
        "pendingQueue": [],
        "animationDurationMs": 800,
        "logEntry": "F1 --[REQ_1]--> F1 | outputs: [OPEN_DOOR] | floor: F1 | queue: []"
      }
    ],
    "finalState": "F2",
    "finalFloor": 2
  }
}
```

---

## How It Works

### 1. Request Submission
Add floor numbers to the queue using the **Control Panel** or the **Cabin Panel** buttons. Click **Run Simulation** — the frontend calls `POST /api/simulate` with the full request list.

### 2. EFSM Execution (Backend)
The pure engine in `packages/shared/src/efsm.ts` processes each floor request and automatically injects `SENSOR_ARRIVED` events as the elevator moves between floors. It returns a complete, deterministic `SimulationTrace`.

### 3. Animation Playback (Frontend)
The `useSimulationPlayer` hook consumes the trace steps sequentially, waiting exactly `animationDurationMs / playbackSpeed` milliseconds between steps. This decouples visual animation timing from backend logic — preventing temporal desynchronization.

### 4. Visual Feedback
- **Elevator Shaft**: The cabin moves to the correct floor using Framer Motion spring physics. Doors animate open/close.
- **FSM Graph**: The active state node glows and pulses. The current transition edge turns blue and animates.
- **Transition Log**: Each completed step appears with its input, output, and queue state.

---

## Design Choices

### Why EFSM over pure FSM?
A pure FSM has no memory beyond its current state. If the elevator is moving to F3 and a user presses F2, a basic FSM drops that request. The **Extended FSM** adds a `pendingQueue` array to the state context, enabling proper multi-request scheduling.

### Why compile the full trace on the backend?
Real-time REST APIs for animation create race conditions — the backend resolves state instantly while the frontend is still animating. By compiling the complete trace up-front and sending it with duration metadata, the frontend can animate independently without any synchronization issues.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | TypeScript (strict mode) |
| Frontend framework | React 18 + Vite 5 |
| Styling | Tailwind CSS v3 |
| Animations | Framer Motion |
| Graph visualizer | @xyflow/react (ReactFlow) |
| State management | Zustand |
| Backend | Node.js + Express |
| Validation | Zod |
| Dev runner | tsx (TypeScript execute) |
| Package management | npm workspaces |

---

## License

MIT
