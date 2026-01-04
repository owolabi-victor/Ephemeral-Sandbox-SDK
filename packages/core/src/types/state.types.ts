// src/types/state.types.ts
// ====================================
// DISCRIMINATED UNION FOR SANDBOX STATES
// The 'status' property is our discriminant
// ====================================

// Individual state types
export type CreatingState = {
  status: 'creating';
  containerId: null;
  progress: number;        // 0-100
  startedAt: Date;
};

export type RunningState = {
  status: 'running';
  containerId: string;
  progress: 100;
  startedAt: Date;
  readyAt: Date;
  uptime: number;          // milliseconds
  url: string;
};

export type StoppingState = {
  status: 'stopping';
  containerId: string;
  progress: number;        // Going down from 100
  startedAt: Date;
  readyAt: Date;
  stoppingAt: Date;
};

export type StoppedState = {
  status: 'stopped';
  containerId: string;
  progress: 0;
  startedAt: Date;
  readyAt: Date;
  stoppedAt: Date;
};

export type ErrorState = {
  status: 'error';
  containerId: string | null;  // May have failed before creating container
  progress: number;
  startedAt: Date;
  failedAt: Date;
  error: Error;
};

export type DestroyedState = {
  status: 'destroyed';
  containerId: string | null;
  progress: 0;
  startedAt: Date;
  destroyedAt: Date;
};

// ====================================
// THE DISCRIMINATED UNION
// Union of all possible states
// ====================================

export type SandboxState = 
  | CreatingState
  | RunningState
  | StoppingState
  | StoppedState
  | ErrorState
  | DestroyedState;

// ====================================
// Extract just the status type
// ====================================

export type SandboxStatus = SandboxState['status'];
// Result: 'creating' | 'running' | 'stopping' | 'stopped' | 'error' | 'destroyed'

// ====================================
// HELPER TYPE: Extract state by status
// ====================================

export type StateByStatus<S extends SandboxStatus> = Extract<
  SandboxState,
  { status: S }
>;

// Usage:
// type Running = StateByStatus<'running'>;  // RunningState
// type Stopped = StateByStatus<'stopped'>;  // StoppedState

// ====================================
// HOW TO READ Extract:
// Extract<Union, Condition> = "Get types from Union that match Condition"
// 
// Extract<SandboxState, { status: 'running' }>
// = Get all types from SandboxState where status is 'running'
// = RunningState
// ====================================


// ====================================
// STATE TRANSITION MAP
// Defines which transitions are valid
// ====================================

export type StateTransitions = {
  creating: ['running', 'error', 'destroyed'];
  running: ['stopping', 'error', 'destroyed'];
  stopping: ['stopped', 'error'];
  stopped: ['destroyed'];
  error: ['destroyed'];
  destroyed: never[];  // Terminal state - no transitions out
};

// ====================================
// TYPE-SAFE TRANSITION VALIDATION
// ====================================

export type ValidTransition<
  From extends SandboxStatus,
  To extends SandboxStatus
> = To extends StateTransitions[From][number] ? To : never;

// ====================================
// HOW TO READ THIS:
// ValidTransition<'creating', 'running'>
// = Is 'running' in StateTransitions['creating']?
// = Is 'running' in ['running', 'error', 'destroyed']?
// = Yes! Result: 'running'
//
// ValidTransition<'creating', 'stopped'>
// = Is 'stopped' in StateTransitions['creating']?
// = Is 'stopped' in ['running', 'error', 'destroyed']?
// = No! Result: never (invalid!)
// ====================================

// ====================================
// HELPER: Check if transition is valid (runtime)
// ====================================

export function isValidTransition(
  from: SandboxStatus,
  to: SandboxStatus
): boolean {
  const transitions: StateTransitions = {
    creating: ['running', 'error', 'destroyed'],
    running: ['stopping', 'error', 'destroyed'],
    stopping: ['stopped', 'error'],
    stopped: ['destroyed'],
    error: ['destroyed'],
    destroyed: []
  };
  
  return (transitions[from] as SandboxStatus[]).includes(to);
}