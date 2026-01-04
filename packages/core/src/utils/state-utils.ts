// ====================================
// UTILITY FUNCTIONS WITH TYPE NARROWING
// ====================================

import {type SandboxState, type SandboxStatus } from '../types/state.types.js';

// ====================================
// TYPE GUARD: Check if state is operational
// ====================================

export function isOperational(
  state: SandboxState
): state is Extract<SandboxState, { status: 'running' | 'stopping' }> {
  return state.status === 'running' || state.status === 'stopping';
}

// Usage:
// if (isOperational(state)) {
//   console.log(state.containerId);  // TypeScript knows this exists!
//   console.log(state.readyAt);      // And this!
// }

// ====================================
// TYPE GUARD: Check if state has container
// ====================================

export function hasContainer(
  state: SandboxState
): state is Exclude<SandboxState, { containerId: null }> {
  return state.containerId !== null;
}

// ====================================
// EXHAUSTIVE CHECK
// Ensures all cases are handled in switch statements
// ====================================

export function assertNever(value: never): never {
  throw new Error(`Unhandled discriminated union member: ${JSON.stringify(value)}`);
}

// ====================================
// FORMAT STATE FOR DISPLAY
// Uses exhaustive switch to ensure all states handled
// ====================================

export function formatState(state: SandboxState): string {
  switch (state.status) {
    case 'creating':
      return `Creating... ${state.progress}%`;
    
    case 'running':
      return `Running (uptime: ${Math.floor(state.uptime / 1000)}s)`;
    
    case 'stopping':
      return `Stopping... ${state.progress}%`;
    
    case 'stopped':
      return `Stopped at ${state.stoppedAt.toLocaleString()}`;
    
    case 'error':
      return `Error: ${state.error.message}`;
    
    case 'destroyed':
      return `Destroyed at ${state.destroyedAt.toLocaleString()}`;
    
    default:
      // If we add a new status and forget to handle it,
      // TypeScript will show an error here!
      return assertNever(state);
  }
}

// ====================================
// GET STATE METADATA
// Shows how TypeScript narrows in each case
// ====================================

export function getStateMetadata(state: SandboxState) {
  const base = {
    status: state.status,
    hasContainer: hasContainer(state),
    isOperational: isOperational(state)
  };

  switch (state.status) {
    case 'creating':
      return {
        ...base,
        progress: state.progress,
        eta: estimateETA(state.progress)
      };
    
    case 'running':
      return {
        ...base,
        url: state.url,
        uptime: state.uptime,
        containerId: state.containerId
      };
    
    case 'stopping':
      return {
        ...base,
        progress: state.progress,
        containerId: state.containerId
      };
    
    case 'stopped':
      return {
        ...base,
        stoppedAt: state.stoppedAt,
        duration: state.stoppedAt.getTime() - state.readyAt.getTime()
      };
    
    case 'error':
      return {
        ...base,
        error: state.error.message,
        containerId: state.containerId
      };
    
    case 'destroyed':
      return {
        ...base,
        destroyedAt: state.destroyedAt
      };
    
    default:
      return assertNever(state);
  }
}

function estimateETA(progress: number): string {
  const remaining = 100 - progress;
  const seconds = Math.ceil(remaining / 10); // Rough estimate
  return `~${seconds}s`;
}