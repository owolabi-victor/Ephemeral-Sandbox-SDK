// packages/core/src/index.ts
// ====================================
// MAIN EXPORT FILE
// This is what users import when they use your SDK
// ====================================

// Core SDK
export { SandboxSDK } from './core/SandboxSDK.js';
export { SandboxBuilder } from './builders/SandboxBuilder.js';
export { StateMachine } from './core/StateMachine.js';
export { DockerManager } from './docker/DockerManager.js';

// Types
// Runtime primitives
export type {
  RuntimeType
} from './types/runtime.types.js';

// Runtime configs (conditional types)
export type {
  RuntimeConfig,
  ReactConfig,
  NodeConfig,
  FullStackConfig
} from './types/sandbox.types.js';


export type {
  SandboxState,
  SandboxStatus,
  CreatingState,
  RunningState,
  StoppingState,
  StoppedState,
  ErrorState,
  DestroyedState
} from './types/state.types.js';

export type {
  SandboxPermissions,
  SandboxActions,
  Permissions,
  Role
} from './types/permission.types.js';

export type {
  SandboxID,
  ContainerName,
  RuntimeContainerName,
  SandboxURL
} from './types/identifier.types.js';

// Schemas
export {
  CreateSandboxSchema,
  RuntimeTypeSchema,
  TTLSchema,
  SandboxNameSchema
} from './validation/sandbox.schemas.js';

// Utilities
export {
  isOperational,
  hasContainer,
  formatState,
  getStateMetadata
} from './utils/state-utils.js';

export {
  isReactRuntime,
  isReactConfig,
  isNodeConfig,
  isFullStackConfig,
  isSandboxID,
  isValidTTL
} from './utils/type-guards.js';

// Version
export const VERSION = '1.0.0';