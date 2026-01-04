// src/types/sandbox.types.ts
// ====================================
// SLIGHTLY ADVANCED: Conditional Types
// This is where TypeScript gets cool!
// ====================================

import type { RuntimeType } from './runtime.types.js';
import type { SandboxPermissions } from './permission.types.js';
import type { SandboxState } from './state.types.js';

// Step 1: Define what each runtime needs
export interface ReactConfig {
  port: number;
  viteConfig?: object;
}

export interface NodeConfig {
  port: number;
  entry: string;
}

export interface FullStackConfig {
  frontend: ReactConfig;
  backend: NodeConfig;
}

export interface PythonConfig {
  script: string;
}

// Step 2: THE MAGIC - Conditional Types
// Read this as: "IF runtime is 'react', THEN use ReactConfig"
export type RuntimeConfig<T extends RuntimeType> = 
  T extends 'react' ? ReactConfig :
  T extends 'node' ? NodeConfig :
  T extends 'fullstack' ? FullStackConfig :
  T extends 'python' ? PythonConfig :
  never;

// ====================================
// HOW TO READ THIS:
// T extends RuntimeType = T must be 'react', 'node', or 'fullstack'
// T extends 'react' ? = "If T is 'react'"
// ReactConfig : = "Then the type is ReactConfig"
// never = "This should never happen" (TypeScript's error type)
// ====================================

export interface Sandbox<TRuntime extends RuntimeType> {
  id: string;
  name: string;
  runtime: TRuntime;
  config: RuntimeConfig<TRuntime>;
  ttl: string;
  url: string;
  permissions: SandboxPermissions;  // ← NEW!
  state: SandboxState;
  createdAt: Date;
  expiresAt: Date;
}