import { StateMachine } from './core/StateMachine.js';
import type { CreatingState, RunningState, StoppedState, ErrorState } from './types/state.types.js';
import { formatState, getStateMetadata } from './utils/state-utils.js';

// ====================================
// INTERACTIVE EXERCISE:
// Watch TypeScript narrow types in real-time!
// ====================================

async function main() {
  console.log('=== State Machine Demo ===\n');

  // ====================================
  // TEST 1: Valid state transitions
  // ====================================
  
  console.log('--- Test 1: Valid Transitions ---');
  
  const initialState: CreatingState = {
    status: 'creating',
    containerId: null,
    progress: 50,
    startedAt: new Date()
  };

  const machine = new StateMachine(initialState);

  // Listen to all state changes
  machine.on('stateChange', (event) => {
    console.log(`State changed: ${event.from.status} -> ${event.to.status}`);
  });

  // Listen to specific transition
  machine.on('transition:creating->running', () => {
    console.log('🚀 Sandbox is now operational!');
  });

  console.log('Initial state:', formatState(machine.getState()));
  console.log('Metadata:', getStateMetadata(machine.getState()));

  // Transition to running
  const runningState: RunningState = {
    status: 'running',
    containerId: 'cnt-abc123',
    progress: 100,
    startedAt: initialState.startedAt,
    readyAt: new Date(),
    uptime: 5000,
    url: 'http://localhost:3000'
  };

  machine.transition(runningState);
  console.log('\nAfter transition:', formatState(machine.getState()));

  // Now we can get uptime!
  if (machine.isRunning()) {
    console.log('Uptime:', machine.getUptime(), 'ms');
  }

  // ====================================
  // TEST 2: Invalid transition (should fail)
  // ====================================
  
  console.log('\n--- Test 2: Invalid Transition ---');
  
  try {
    const stoppedState: StoppedState = {
      status: 'stopped',
      containerId: 'cnt-abc123',
      progress: 0,
      startedAt: initialState.startedAt,
      readyAt: runningState.readyAt,
      stoppedAt: new Date()
    };

    // Try to go from 'running' directly to 'stopped' (invalid!)
    machine.transition(stoppedState);
    console.log('❌ Should have thrown error!');
  } catch (error) {
  if (error instanceof Error) {
    console.log('✅ Correctly caught invalid transition:', error.message);
  } else {
    console.log('✅ Correctly caught invalid transition:', String(error));
  }
}


  // ====================================
  // TEST 3: Complete lifecycle
  // ====================================
  
  console.log('\n--- Test 3: Complete Lifecycle ---');
  
  const lifecycle = new StateMachine({
    status: 'creating',
    containerId: null,
    progress: 0,
    startedAt: new Date()
  });

  // Track all transitions
  const transitions: string[] = [];
  lifecycle.on('stateChange', (event) => {
    transitions.push(`${event.from.status} -> ${event.to.status}`);
  });

  // 1. Creating -> Running
  lifecycle.transition({
    status: 'running',
    containerId: 'cnt-xyz',
    progress: 100,
    startedAt: lifecycle.getState().startedAt,
    readyAt: new Date(),
    uptime: 1000,
    url: 'http://localhost:3000'
  });

  // 2. Running -> Stopping
  lifecycle.transition({
    status: 'stopping',
    containerId: 'cnt-xyz',
    progress: 75,
    startedAt: lifecycle.getState().startedAt,
    readyAt: (lifecycle.getState() as RunningState).readyAt,
    stoppingAt: new Date()
  });

  // 3. Stopping -> Stopped
  lifecycle.transition({
    status: 'stopped',
    containerId: 'cnt-xyz',
    progress: 0,
    startedAt: lifecycle.getState().startedAt,
    readyAt: (lifecycle.getState() as any).readyAt,
    stoppedAt: new Date()
  });

  // 4. Stopped -> Destroyed
  lifecycle.transition({
    status: 'destroyed',
    containerId: 'cnt-xyz',
    progress: 0,
    startedAt: lifecycle.getState().startedAt,
    destroyedAt: new Date()
  });

  console.log('Transitions:', transitions);
  console.log('Final state:', formatState(lifecycle.getState()));

  // ====================================
  // TEST 4: Error state
  // ====================================
  
  console.log('\n--- Test 4: Error Handling ---');
  
  const errorMachine = new StateMachine({
    status: 'creating',
    containerId: null,
    progress: 30,
    startedAt: new Date()
  });

  // Something goes wrong during creation
  const errorState: ErrorState = {
    status: 'error',
    containerId: null,
    progress: 30,
    startedAt: errorMachine.getState().startedAt,
    failedAt: new Date(),
    error: new Error('Docker daemon not responding')
  };

  errorMachine.transition(errorState);
  console.log('Error state:', formatState(errorMachine.getState()));

  if (errorMachine.isError()) {
    console.log('Error details:', errorMachine.getError().message);
  }

  // ====================================
  // TEST 5: Type narrowing in switch
  // ====================================
  
  console.log('\n--- Test 5: Type Narrowing ---');
  
  function describeState(state: import('./types/state.types.js').SandboxState): string {
    switch (state.status) {
      case 'creating':
        // TypeScript knows: state.containerId is null
        return `Creating container (${state.progress}% complete)`;
      
      case 'running':
        // TypeScript knows: state.containerId is string, state.uptime exists
        return `Container ${state.containerId} running for ${state.uptime}ms`;
      
      case 'stopping':
        // TypeScript knows: state.containerId is string
        return `Stopping container ${state.containerId}`;
      
      case 'stopped':
        // TypeScript knows: state.stoppedAt exists
        return `Stopped at ${state.stoppedAt.toISOString()}`;
      
      case 'error':
        // TypeScript knows: state.error exists
        return `Error: ${state.error.message}`;
      
      case 'destroyed':
        // TypeScript knows: state.destroyedAt exists
        return `Destroyed at ${state.destroyedAt.toISOString()}`;
      
      default:
        // This ensures we handle all cases
        // If we add a new status, TypeScript will error here!
        const exhaustive: never = state;
        return exhaustive;
    }
  }

  console.log(describeState(lifecycle.getState()));
}

main().catch(console.error);