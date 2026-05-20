// =============================================================================
// ElevateFSM Backend – Express REST API
// Routes: POST /api/simulate, GET /api/health
// =============================================================================

import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { runSimulation } from '@elevate-fsm/shared';
import type { SimulateResponse, Floor } from '@elevate-fsm/shared';

const app = express();
const PORT = process.env.PORT ?? 3001;

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors({ origin: '*' }));
app.use(express.json());

// Request logger
app.use((req, _res, next) => {
  const ts = new Date().toISOString();
  console.log(`\x1b[36m[${ts}]\x1b[0m ${req.method} ${req.path}`);
  next();
});

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------
const SimulateRequestSchema = z.object({
  requests: z
    .array(z.union([z.literal(1), z.literal(2), z.literal(3)]))
    .min(1, 'At least one floor request is required')
    .max(20, 'Maximum 20 floor requests per batch'),
  startFloor: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'ElevateFSM Backend' });
});

/**
 * POST /api/simulate
 * Body: { requests: Floor[], startFloor?: Floor }
 * Response: SimulateResponse with full deterministic trace
 */
app.post('/api/simulate', (req, res) => {
  const parseResult = SimulateRequestSchema.safeParse(req.body);

  if (!parseResult.success) {
    const errorResponse: SimulateResponse = {
      success: false,
      trace: {
        inputSequence: [],
        transitions: [],
        finalState: 'F1',
        finalFloor: 1,
      },
      error: parseResult.error.issues.map((i) => i.message).join('; '),
    };
    res.status(400).json(errorResponse);
    return;
  }

  const { requests, startFloor } = parseResult.data;

  try {
    console.log(
      `\x1b[32m[EFSM]\x1b[0m Running simulation: floors=[${requests.join(',')}] start=F${startFloor ?? 1}`,
    );

    const trace = runSimulation(requests as Floor[], startFloor as Floor | undefined);

    // Pretty-print transition log to terminal
    console.log(`\x1b[33m[EFSM]\x1b[0m Transition log (${trace.transitions.length} steps):`);
    trace.transitions.forEach((t) => {
      console.log(
        `  \x1b[90mStep ${String(t.step).padStart(2, '0')}\x1b[0m  ${t.logEntry}`,
      );
    });
    console.log(
      `\x1b[32m[EFSM]\x1b[0m Final: ${trace.finalState} | Floor F${trace.finalFloor}`,
    );

    const response: SimulateResponse = { success: true, trace };
    res.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error(`\x1b[31m[EFSM ERROR]\x1b[0m ${message}`);
    const errorResponse: SimulateResponse = {
      success: false,
      trace: { inputSequence: [], transitions: [], finalState: 'F1', finalFloor: 1 },
      error: message,
    };
    res.status(500).json(errorResponse);
  }
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\x1b[35m╔══════════════════════════════════════════╗\x1b[0m`);
  console.log(`\x1b[35m║   ElevateFSM Backend  –  Port ${PORT}     ║\x1b[0m`);
  console.log(`\x1b[35m╚══════════════════════════════════════════╝\x1b[0m`);
  console.log(`  Health: http://localhost:${PORT}/api/health`);
  console.log(`  Simulate: POST http://localhost:${PORT}/api/simulate`);
});
