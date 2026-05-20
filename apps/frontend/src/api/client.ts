// =============================================================================
// API client – talks to the Express backend
// =============================================================================

import type { SimulateResponse, Floor } from '@elevate-fsm/shared';

const BASE_URL = '/api';

export async function simulateElevator(
  requests: Floor[],
  startFloor: Floor = 1,
): Promise<SimulateResponse> {
  const res = await fetch(`${BASE_URL}/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests, startFloor }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Server error ${res.status}: ${text}`);
  }

  return res.json() as Promise<SimulateResponse>;
}

export async function healthCheck(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}
