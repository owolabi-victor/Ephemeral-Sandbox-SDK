// src/core/StateMachine.ts
// ====================================
// TYPE-SAFE STATE MACHINE
// Manages state transitions with validation
// ====================================

import { 
  type SandboxState, 
  type SandboxStatus,
  isValidTransition, 
  type CreatingState 
} from '../types/state.types.js';
import { EventEmitter } from 'events';

export class StateMachine extends EventEmitter {
  private currentState: SandboxState;

  constructor(initialState: SandboxState) {
    super();
    this.currentState = initialState;
  }

  // ====================================
  // GET CURRENT STATE
  // ====================================
  
  getState(): SandboxState {
    return this.currentState;
  }

  getStatus(): SandboxStatus {
    return this.currentState.status;
  }

  // ====================================
  // CHECK STATE TYPE (Type Guards)
  // ====================================
  
  isCreating(): this is { currentState: Extract<SandboxState, { status: 'creating' }> } {
    return this.currentState.status === 'creating';
  }

  isRunning(): boolean {
    return this.currentState.status === 'running';
  }

  isStopped(): this is { currentState: Extract<SandboxState, { status: 'stopped' }> } {
    return this.currentState.status === 'stopped';
  }

  isError(): boolean {
    return this.currentState.status === 'error';
  }

  // ====================================
  // UPDATE PROGRESS (without state transition)
  // Only valid during 'creating' state
  // ====================================
  
  updateProgress(progress: number): void {
    if (this.currentState.status !== 'creating') {
      throw new Error('Can only update progress during creation');
    }
    
    // Validate progress is between 0-99 (100 means we should transition to running)
    if (progress < 0 || progress >= 100) {
      throw new Error('Progress must be between 0 and 99 during creation');
    }
    
    this.currentState = {
      ...this.currentState,
      progress
    } as CreatingState;
    
    this.emit('progressUpdate', { progress, timestamp: new Date() });
  }

  // ====================================
  // STATE TRANSITION
  // ====================================
  
  transition(newState: SandboxState): void {
    const from = this.currentState.status;
    const to = newState.status;

    // Validate transition
    if (!isValidTransition(from, to)) {
      throw new Error(
        `Invalid state transition: ${from} -> ${to}. ` +
        `Valid transitions from ${from}: ${this.getValidTransitions(from).join(', ')}`
      );
    }

    const previousState = this.currentState;
    this.currentState = newState;

    // Emit events
    this.emit('stateChange', {
      from: previousState,
      to: newState,
      timestamp: new Date()
    });

    this.emit(`transition:${from}->${to}`, {
      from: previousState,
      to: newState,
      timestamp: new Date()
    });

    // Status-specific events
    this.emit(`status:${to}`, newState);
  }

  // ====================================
  // HELPER METHODS
  // ====================================
  
  private getValidTransitions(status: SandboxStatus): SandboxStatus[] {
    const transitions = {
      creating: ['running', 'error', 'destroyed'],
      running: ['stopping', 'error', 'destroyed'],
      stopping: ['stopped', 'error'],
      stopped: ['destroyed'],
      error: ['destroyed'],
      destroyed: []
    };
    return transitions[status] as SandboxStatus[];
  }

  // ====================================
  // CONDITIONAL METHODS (only work in certain states)
  // ====================================
  
  getUptime(): number {
    if (this.currentState.status === 'running') {
      // TypeScript KNOWS currentState has uptime property!
      return this.currentState.uptime;
    }
    throw new Error('Cannot get uptime - sandbox is not running');
  }

  getError(): Error {
    if (this.currentState.status === 'error') {
      // TypeScript KNOWS currentState has error property!
      return this.currentState.error;
    }
    throw new Error('Cannot get error - sandbox is not in error state');
  }

  getContainerId(): string {
    if (this.currentState.status === 'creating') {
      throw new Error('Container not created yet');
    }
    
    if (this.currentState.status === 'error' && !this.currentState.containerId) {
      throw new Error('Container was never created');
    }

    if (!this.currentState.containerId) {
      throw new Error('Container ID is not available');
    }

    // TypeScript KNOWS containerId is string here!
    return this.currentState.containerId;
  }
}