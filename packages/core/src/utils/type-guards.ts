// ====================================
// TYPE GUARDS: Functions that narrow types at runtime
// ====================================

import type { RuntimeType } from '../types/runtime.types.js';
import type { ReactConfig, NodeConfig, FullStackConfig } from '../types/sandbox.types.js';

// ====================================
// BASIC TYPE GUARD
// ====================================

export function isReactRuntime(runtime: RuntimeType): runtime is 'react' {
  return runtime === 'react';
}

// ====================================
// HOW TO READ THIS:
// runtime is 'react'  ← This is a "type predicate"
// 
// If function returns true, TypeScript KNOWS runtime is 'react'
// This "narrows" the type from RuntimeType to 'react'
// ====================================

// Usage example:
function example(runtime: RuntimeType) {
  if (isReactRuntime(runtime)) {
    // Inside here, TypeScript knows: runtime is 'react'
    console.log('This is React!');
  }
}

// ====================================
// CONFIG TYPE GUARDS
// ====================================

export function isReactConfig(config: any): config is ReactConfig {
  return (
    typeof config === 'object' &&
    config !== null &&
    'port' in config &&
    typeof config.port === 'number' &&
    (!('entry' in config)) // React doesn't have 'entry'
  );
}

export function isNodeConfig(config: any): config is NodeConfig {
  return (
    typeof config === 'object' &&
    config !== null &&
    'port' in config &&
    'entry' in config &&
    typeof config.port === 'number' &&
    typeof config.entry === 'string'
  );
}

export function isFullStackConfig(config: any): config is FullStackConfig {
  return (
    typeof config === 'object' &&
    config !== null &&
    'frontend' in config &&
    'backend' in config &&
    isReactConfig(config.frontend) &&
    isNodeConfig(config.backend)
  );
}

// ====================================
// GENERIC TYPE GUARD
// ====================================

export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${value}`);
}

// ====================================
// This is used in exhaustive switch statements:
// 
// switch (runtime) {
//   case 'react': return handleReact();
//   case 'node': return handleNode();
//   case 'fullstack': return handleFullStack();
//   default: return assertNever(runtime); // TypeScript error if case is missed!
// }
// ====================================

// ====================================
// STRING PATTERN TYPE GUARDS
// ====================================

export function isSandboxID(value: string): value is `sb-${string}` {
  return value.startsWith('sb-');
}

export function isValidTTL(value: string): boolean {
  return /^\d+h$/.test(value);
}

export function isValidPort(port: number): boolean {
  return Number.isInteger(port) && port >= 1000 && port <= 65535;
}