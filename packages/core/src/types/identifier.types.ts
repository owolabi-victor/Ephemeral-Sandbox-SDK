// ====================================
// BEGINNER EXPLANATION:
// Template literal types enforce string patterns at compile-time
// ====================================

// Example 1: Simple prefix
type SandboxID = `sb-${string}`;

const validId: SandboxID = 'sb-abc123';     // ✅
const validId2: SandboxID = 'sb-xyz-456';   // ✅
// const invalidId: SandboxID = 'sandbox-1'; // ❌ Must start with 'sb-'

// ====================================
// HOW TO READ THIS:
// `sb-${string}` means:
// - Must start with literal 'sb-'
// - Followed by any string
// ====================================

// Example 2: Multiple parts
type ContainerName = `sandbox_${string}_${string}`;

const container: ContainerName = 'sandbox_myapp_react';  // ✅
// const bad: ContainerName = 'sandbox_myapp';           // ❌ Need two underscores

// Example 3: With unions
import type { RuntimeType } from './runtime.types.js';

type RuntimeContainerName = `sandbox_${string}_${RuntimeType}`;

const reactContainer: RuntimeContainerName = 'sandbox_myapp_react';      // ✅
const nodeContainer: RuntimeContainerName = 'sandbox_api_node';          // ✅
// const badContainer: RuntimeContainerName = 'sandbox_myapp_python';    // ❌ 'python' not in RuntimeType

// ====================================
// THE POWER: TypeScript expands the union!
// RuntimeContainerName = 
//   | `sandbox_${string}_react`
//   | `sandbox_${string}_node`
//   | `sandbox_${string}_fullstack`
// ====================================

// Example 4: Numeric patterns
type PortNumber = `${number}`;

const port1: PortNumber = '3000';  // ✅
const port2: PortNumber = '8080';  // ✅
// const port3: PortNumber = 'abc'; // ❌ Must be number

// Example 5: Combined patterns
type SandboxURL = `http://localhost:${number}/${SandboxID}`;

const url: SandboxURL = 'http://localhost:3000/sb-abc123';  // ✅
// const badUrl: SandboxURL = 'https://google.com';         // ❌ Wrong pattern

// ====================================
// REAL-WORLD USE CASE: Event names
// ====================================

type SandboxEvent = 
  | 'sandbox:created'
  | 'sandbox:started'
  | 'sandbox:stopped'
  | 'sandbox:deleted';

type SandboxEventName = `sandbox:${string}`;

// This is more flexible - allows ANY sandbox event
const customEvent: SandboxEventName = 'sandbox:customAction'; // ✅


// ====================================
// ADVANCED: Combining template literals with utilities
// ====================================

// Example 1: Uppercase/Lowercase
type UppercaseEvent = Uppercase<'sandbox:created'>;
// Result: 'SANDBOX:CREATED'

type LowercaseEvent = Lowercase<'SANDBOX:CREATED'>;
// Result: 'sandbox:created'

// Example 2: Extract parts from template literals
type ExtractRuntime<T extends string> = 
  T extends `sandbox_${string}_${infer Runtime}` ? Runtime : never;

type Extracted = ExtractRuntime<'sandbox_myapp_react'>;
// Result: 'react'

// ====================================
// HOW TO READ THIS:
// T extends `pattern_${infer X}` ? X : never
// 
// "If T matches the pattern, extract X, otherwise never"
// infer = "capture this part and give it a name"
// ====================================

// Example 3: Build complex IDs
type Timestamp = `${number}`;
type UniqueID = `${Timestamp}-${string}`;

type FullSandboxID = `sb-${UniqueID}`;
// Result: `sb-${number}-${string}`

const fullId: FullSandboxID = 'sb-1234567890-abc';  // ✅

// ====================================
// PRACTICAL: Type-safe resource paths
// ====================================

type ResourceType = 'sandbox' | 'container' | 'volume';
type ResourceID = string;
type ResourcePath = `/${ResourceType}/${ResourceID}`;

const sandboxPath: ResourcePath = '/sandbox/sb-abc123';      // ✅
const containerPath: ResourcePath = '/container/cnt-xyz';    // ✅
// const badPath: ResourcePath = '/unknown/123';             // ❌

type LogLevel = 'info' | 'warn' | 'error';
type LogMessage = `[${LogLevel}] ${string}`;

const log: LogMessage = '[info] Server started'; // ✅
// const bad: LogMessage = '[debug] Test'; // ❌ 'debug' not in LogLevel

// ====================================
// EXPORT MAIN TYPES
// ====================================

export type { 
  SandboxID, 
  ContainerName, 
  RuntimeContainerName,
  SandboxURL,
  SandboxEvent,
  ResourcePath
};