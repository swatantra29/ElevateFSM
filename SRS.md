# SRS

**Software Requirements Specification (SRS)
1. Introduction**
• **Product Name:** ElevateFSM: N-Floor Elevator State Simulator
• **Objective:** To model the control logic of a multi-floor elevator system as a deterministic Finite State Machine (FSM). The application allows users to simulate internal and external button presses, visualizing the state transitions as the elevator services requests.
**2. Mathematical & TOC Model Specification**
The system models a simplified 3-floor elevator as a Mealy Machine, defined as $M = (Q, \Sigma, O, \delta, \lambda, q_0)$:
• **States ($Q$):** $\{F1, F2, F3, \text{MOVING\_UP}, \text{MOVING\_DOWN}\}$
• **Input Alphabet ($\Sigma$):** $\{REQ_1, REQ_2, REQ_3, \text{SENSOR\_ARRIVED}\}$
• **Output Alphabet ($O$):** $\{\text{OPEN\_DOOR}, \text{CLOSE\_DOOR}, \text{MOTOR\_UP}, \text{MOTOR\_DOWN}, \text{IDLE}\}$
• **Initial State ($q_0$):** $F1$ (Elevator at Floor 1, doors closed).
• **Transition Function ($\delta: Q \times \Sigma \rightarrow Q$) & Output Function ($\lambda: Q \times \Sigma \rightarrow O$):Current State (Q)Input (Σ)Next State (Q′)Output (O)**$F1$$REQ_2$$\text{MOVING\_UP}$$\text{MOTOR\_UP}$$\text{MOVING\_UP}$$\text{SENSOR\_ARRIVED}$ (at F2)$F2$$\text{OPEN\_DOOR}$$F2$$REQ_1$$\text{MOVING\_DOWN}$$\text{MOTOR\_DOWN}$$\text{MOVING\_DOWN}$$\text{SENSOR\_ARRIVED}$ (at F1)$F1$$\text{OPEN\_DOOR}$
**3. Functional Requirements
3.1 Frontend (React/TSX)**
• **Interactive FSM Graph:** A static directed graph showing the 5 core states. The current state must be visually distinguished during simulation.
• **Elevator UI Panel:** A visual representation of a 3-floor building with external call buttons (Up/Down) on each floor and an internal cabin panel (1, 2, 3).
• **Simulation Controls:** Play, pause, and step-through execution modes to observe the state transition sequence.
**3.2 Backend (Node.js/TypeScript)**
• **State Machine Engine:** Validates input strings against the state transition matrix.
• **Transition Logger:** Records the sequence of inputs, states, and outputs to generate an audit trail (e.g., $F1 \xrightarrow{REQ_3} \text{MOVING\_UP} \xrightarrow{\text{SENSOR}} F3$).
**4. Non-Functional Requirements**
• **Stateless REST limits:** The API must treat each interaction either as an append operation to a session trace or evaluate entire input sequences in batch, rather than holding volatile memory on the server.
• **Deterministic Evaluation:** The engine must strictly prevent transitioning to `MOVING_UP` if the current state is $F3$.
**Architectural Analysis & Implementation Flaws**
This "simpler" model introduces immediate logical constraints that you must address in your implementation.
**1. The Pure FSM Memory Limitation**
• **The Flaw:** A pure FSM has no memory beyond its current state. If the elevator is at $F1$ and receives $REQ_3$, it transitions to `MOVING_UP`. If a user at $F2$ presses $REQ_2$ while the elevator is in the `MOVING_UP` state, a basic deterministic FSM cannot "remember" that $REQ_3$ is the final destination after servicing $REQ_2$. It will drop the latter request.
• **The Mitigation:** You must upgrade the theoretical model from a standard FSM to an **Extended Finite State Machine (EFSM)** by introducing an active input queue (an array of pending requests) in your TypeScript backend. The transition function must be evaluated against both the current floor state and the queue array.
**2. Temporal Desynchronization**
• **The Flaw:** FSM transitions are instantaneous mathematically. If you execute $\delta(F1, REQ_3) \rightarrow F3$, the backend logic completes in milliseconds. A web frontend trying to animate an elevator moving between floors will become desynchronized from the backend's immediate state resolution.
• **The Mitigation:** Do not use synchronous REST APIs for real-time simulation. The backend should compile the required transitions into an array of discrete steps with predefined duration metadata. Send the complete array of steps to the React frontend, allowing the UI to iterate through the states visually using `setTimeout` or `requestAnimationFrame` while remaining functionally accurate to the backend's logical output.