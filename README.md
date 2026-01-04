# 🚀 Ephemeral Sandbox SDK

Create temporary, isolated development sandboxes with Docker. Production-ready TypeScript SDK with advanced type safety.

[![npm version](https://img.shields.io/npm/v/ephemeral-sandbox-sdk.svg)](https://www.npmjs.com/package/ephemeral-sandbox-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

## ✨ Features

- 🔒 **Type-Safe**: Advanced TypeScript with generics, conditional types, and discriminated unions
- 🐳 **Docker Integration**: Real container management with resource limits
- ⚡ **Auto-Cleanup**: TTL-based automatic sandbox destruction
- 🎯 **State Machine**: Validated lifecycle transitions
- 🔐 **Permissions**: Role-based access control
- ✅ **Validation**: Runtime validation with Zod
- 📊 **Monitoring**: Real-time resource usage tracking
- 🎨 **CLI**: Beautiful command-line interface

## 📦 Installation
```bash
# Install globally for CLI usage
npm install -g ephemeral-sandbox-sdk

# Or install as a dependency
npm install ephemeral-sandbox-sdk
```

## 🚀 Quick Start

### CLI Usage
```bash
# Initialize
ephemeral-sandbox init

# Create a React sandbox
ephemeral-sandbox create my-app --runtime react --ttl 24h

# List all sandboxes
ephemeral-sandbox list

# View status
ephemeral-sandbox status sb-abc123

# Stop sandbox
ephemeral-sandbox stop sb-abc123

# Destroy sandbox
ephemeral-sandbox destroy sb-abc123
```

### Programmatic Usage
```typescript
import { SandboxSDK } from 'ephemeral-sandbox-sdk';

// Initialize SDK
const sdk = new SandboxSDK();

// Create a sandbox with full type safety
const sandbox = await sdk
  .createSandbox('my-react-app')
  .withRuntime('react')           // Type narrows automatically!
  .withConfig({ port: 3000 })     // TypeScript knows what config is valid
  .withTTL('24h')                 // Auto-cleanup after 24 hours
  .withRole('admin')              // Role-based permissions
  .build();

console.log(sandbox.id);                    // 'sb-abc123'
console.log(sandbox.state.status);          // 'running'
console.log(sandbox.state.url);             // 'http://localhost:3000'

// Monitor resources
const stats = await sandbox.getStats();
console.log(`CPU: ${stats.cpu}%`);
console.log(`Memory: ${stats.memory}MB`);

// Clean up
await sandbox.destroy();
```

## 📚 Advanced Examples

### Full-Stack Sandbox
```typescript
const sandbox = await sdk
  .createSandbox('fullstack-app')
  .withRuntime('fullstack')
  .withConfig({
    frontend: { port: 3000 },
    backend: { port: 4000, entry: './server/index.ts' }
  })
  .withTTL('48h')
  .build();
```

### Custom Permissions
```typescript
const sandbox = await sdk
  .createSandbox('restricted-app')
  .withRuntime('node')
  .withPermissions({
    canStart: true,
    canStop: false,     // Can't stop
    canDelete: false,   // Can't delete
    canExport: true
  })
  .build();
```

### State Machine Events
```typescript
sandbox.stateMachine.on('stateChange', (event) => {
  console.log(`${event.from.status} -> ${event.to.status}`);
});

sandbox.stateMachine.on('status:running', (state) => {
  console.log(`Sandbox is running at ${state.url}`);
});
```

## 🎯 Type Safety

This SDK uses advanced TypeScript patterns for maximum type safety:
```typescript
// Conditional types - config changes based on runtime
type Config = RuntimeConfig<'react'>;  // ReactConfig
type Config = RuntimeConfig<'node'>;   // NodeConfig

// Discriminated unions - state machine
type State = 
  | { status: 'creating'; containerId: null }
  | { status: 'running'; containerId: string; uptime: number };

// Mapped types - permissions
type Permissions<T> = {
  [K in keyof T as `can${Capitalize<string & K>}`]: boolean;
};
```

## 📖 API Reference

### SandboxSDK
```typescript
class SandboxSDK {
  constructor(config?: SandboxSDKConfig);
  createSandbox(name: string): SandboxBuilder;
  healthCheck(): Promise<boolean>;
  listSandboxes(): Promise<Container[]>;
}
```

### SandboxBuilder
```typescript
class SandboxBuilder<TRuntime> {
  withRuntime<T>(runtime: T): SandboxBuilder<T>;
  withConfig(config: RuntimeConfig<TRuntime>): this;
  withTTL(ttl: string): this;
  withRole(role: 'admin' | 'user' | 'guest'): this;
  withPermissions(permissions: Partial<SandboxPermissions>): this;
  build(): Promise<Sandbox>;
}
```

### Sandbox
```typescript
interface Sandbox {
  id: SandboxID;
  name: string;
  runtime: RuntimeType;
  state: SandboxState;
  permissions: SandboxPermissions;
  getStats(): Promise<ContainerStats>;
  getLogs(tail?: number): Promise<string>;
  stop(): Promise<void>;
  destroy(): Promise<void>;
}
```

## 🏗️ Architecture

This SDK demonstrates production-grade TypeScript patterns:

1. **Conditional Types** - Runtime-specific configurations
2. **Generic Builders** - Type transformation through method chaining
3. **Mapped Types** - Automatic permission generation
4. **Template Literals** - Type-safe string patterns
5. **Discriminated Unions** - State machine type safety
6. **Zod Integration** - Runtime validation with type inference

## 🔧 Requirements

- Node.js >= 18.0.0
- Docker installed and running
- TypeScript >= 5.0 (for development)

## 🤝 Contributing

Contributions welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## 📄 License

MIT © [Owolabi victor](https://github.com/owolabi-victor)

## 🙏 Acknowledgments

Built with:
- [Dockerode](https://github.com/apocas/dockerode) - Docker API client
- [Zod](https://github.com/colinhacks/zod) - Runtime validation
- [Commander.js](https://github.com/tj/commander.js) - CLI framework

## 🌟 Show Your Support

Give a ⭐️ if this project helped you!

---

**Made with ❤️ and TypeScript**
```



