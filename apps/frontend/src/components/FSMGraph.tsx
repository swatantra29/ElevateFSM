// =============================================================================
// FSMGraph – Interactive Mealy Machine visualizer using @xyflow/react
// Highlights active nodes and transition edges dynamically
// =============================================================================

import { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeTypes,
  BackgroundVariant,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useElevatorStore } from '../store/elevatorStore';
import type { ElevatorState } from '@elevate-fsm/shared';

// ---------------------------------------------------------------------------
// Custom Node component
// ---------------------------------------------------------------------------

interface StateNodeData extends Record<string, unknown> {
  label: string;
  isActive: boolean;
  isFloor: boolean;
  wasVisited: boolean;
}

function StateNode({ data }: { data: StateNodeData }) {
  return (
    <div
      className={`
        relative px-3 py-2 rounded-xl border-2 font-mono text-xs font-bold
        transition-all duration-300 min-w-[80px] text-center
        ${
          data.isActive
            ? 'border-brand-400 bg-brand-900/60 text-brand-200 shadow-lg node-active'
            : data.wasVisited
              ? 'border-slate-500/60 bg-surface-600/60 text-slate-300'
              : 'border-white/10 bg-surface-700/60 text-slate-500'
        }
      `}
    >
      {/* Floor badge */}
      {data.isFloor && (
        <div
          className={`absolute -top-1 -right-1 w-3 h-3 rounded-full text-[8px] flex items-center justify-center
          ${data.isActive ? 'bg-brand-400' : 'bg-surface-500 border border-white/10'}`}
        />
      )}

      {/* State label */}
      <div>{data.label}</div>

      {/* Active indicator */}
      {data.isActive && (
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-brand-400 animate-ping" />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Node layout positions
// ---------------------------------------------------------------------------

const NODE_POSITIONS: Record<ElevatorState, { x: number; y: number }> = {
  F3: { x: 250, y: 30 },
  F2: { x: 250, y: 200 },
  F1: { x: 250, y: 370 },
  MOVING_UP: { x: 60, y: 200 },
  MOVING_DOWN: { x: 440, y: 200 },
};

// ---------------------------------------------------------------------------
// Edge definitions (formal transition table)
// ---------------------------------------------------------------------------

const STATIC_EDGES = [
  // F1 transitions
  { id: 'f1-mu', source: 'F1', target: 'MOVING_UP', label: 'REQ_2/REQ_3\n→ MOTOR_UP' },
  // F2 transitions
  { id: 'f2-mu', source: 'F2', target: 'MOVING_UP', label: 'REQ_3 → MOTOR_UP' },
  { id: 'f2-md', source: 'F2', target: 'MOVING_DOWN', label: 'REQ_1 → MOTOR_DOWN' },
  // F3 transitions
  { id: 'f3-md', source: 'F3', target: 'MOVING_DOWN', label: 'REQ_1/REQ_2\n→ MOTOR_DOWN' },
  // MOVING_UP → Fx (SENSOR_ARRIVED)
  { id: 'mu-f2', source: 'MOVING_UP', target: 'F2', label: 'SENSOR\n→ OPEN_DOOR' },
  { id: 'mu-f3', source: 'MOVING_UP', target: 'F3', label: 'SENSOR\n→ OPEN_DOOR' },
  // MOVING_DOWN → Fx (SENSOR_ARRIVED)
  { id: 'md-f2', source: 'MOVING_DOWN', target: 'F2', label: 'SENSOR\n→ OPEN_DOOR' },
  { id: 'md-f1', source: 'MOVING_DOWN', target: 'F1', label: 'SENSOR\n→ OPEN_DOOR' },
  // Self-loop (stay at floor if already there)
  { id: 'f1-self', source: 'F1', target: 'F1', label: 'REQ_1 → OPEN_DOOR' },
  { id: 'f2-self', source: 'F2', target: 'F2', label: 'REQ_2 → OPEN_DOOR' },
  { id: 'f3-self', source: 'F3', target: 'F3', label: 'REQ_3 → OPEN_DOOR' },
];

const nodeTypes: NodeTypes = {
  stateNode: StateNode as unknown as NodeTypes[string],
};

// ---------------------------------------------------------------------------
// FSMGraph component
// ---------------------------------------------------------------------------

export default function FSMGraph() {
  const { displayState, steps, currentStepIndex } = useElevatorStore();

  // Determine visited states from history
  const visitedStates = useMemo<Set<ElevatorState>>(() => {
    const visited = new Set<ElevatorState>();
    for (let i = 0; i <= currentStepIndex && i < steps.length; i++) {
      visited.add(steps[i].record.fromState);
      visited.add(steps[i].record.toState);
    }
    return visited;
  }, [steps, currentStepIndex]);

  // Determine active edge (last transition taken)
  const activeEdgeId = useMemo<string | null>(() => {
    if (currentStepIndex < 0 || currentStepIndex >= steps.length) return null;
    const rec = steps[currentStepIndex].record;
    const fromId = rec.fromState;
    const toId = rec.toState;
    const match = STATIC_EDGES.find(
      (e) => e.source === fromId && e.target === toId,
    );
    return match?.id ?? null;
  }, [steps, currentStepIndex]);

  const initialNodes: Node[] = useMemo(
    () =>
      (Object.keys(NODE_POSITIONS) as ElevatorState[]).map((state) => ({
        id: state,
        type: 'stateNode',
        position: NODE_POSITIONS[state],
        data: {
          label: state.replace('_', '\n'),
          isActive: displayState === state,
          isFloor: ['F1', 'F2', 'F3'].includes(state),
          wasVisited: visitedStates.has(state),
        } satisfies StateNodeData,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [displayState, visitedStates],
  );

  const initialEdges: Edge[] = useMemo(
    () =>
      STATIC_EDGES.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: e.id === activeEdgeId,
        style: {
          stroke: e.id === activeEdgeId ? '#5c7cfa' : '#374151',
          strokeWidth: e.id === activeEdgeId ? 3 : 1.5,
        },
        labelStyle: {
          fill: e.id === activeEdgeId ? '#93c5fd' : '#6b7280',
          fontSize: 9,
          fontFamily: 'JetBrains Mono, monospace',
        },
        labelBgStyle: {
          fill: '#13161e',
          fillOpacity: 0.85,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: e.id === activeEdgeId ? '#5c7cfa' : '#374151',
        },
        type: e.source === e.target ? 'selfConnecting' : 'smoothstep',
      })),
    [activeEdgeId],
  );

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const onConnect = useCallback(
    (params: Parameters<typeof addEdge>[0]) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  // Sync node/edge data on changes
  const liveNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          isActive: displayState === n.id,
          wasVisited: visitedStates.has(n.id as ElevatorState),
        },
      })),
    [nodes, displayState, visitedStates],
  );

  const liveEdges = useMemo(
    () =>
      initialEdges.map((e) => ({
        ...e,
        animated: e.id === activeEdgeId,
        style: {
          stroke: e.id === activeEdgeId ? '#5c7cfa' : '#374151',
          strokeWidth: e.id === activeEdgeId ? 3 : 1.5,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: e.id === activeEdgeId ? '#5c7cfa' : '#374151',
        },
      })),
    [initialEdges, activeEdgeId],
  );

  return (
    <div className="w-full h-full rounded-xl overflow-hidden border border-white/5">
      <ReactFlow
        nodes={liveNodes}
        edges={liveEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        colorMode="dark"
        defaultEdgeOptions={{ animated: false }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#222638"
        />
        <Controls
          style={{ background: '#13161e', border: '1px solid #222638', borderRadius: '8px' }}
        />
        <MiniMap
          nodeColor={(n) =>
            (n.data as StateNodeData).isActive
              ? '#4c6ef5'
              : (n.data as StateNodeData).wasVisited
                ? '#374151'
                : '#1a1e2a'
          }
          maskColor="#0d0f1488"
          style={{ background: '#13161e', border: '1px solid #222638', borderRadius: '8px' }}
        />
      </ReactFlow>
    </div>
  );
}
