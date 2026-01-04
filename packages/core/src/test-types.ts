import type { RuntimeConfig } from './types/sandbox.types.js';
// import { SandboxSDK } from './core/SandboxSDK';


// ====================================
// INTERACTIVE EXERCISE:
// Hover over each variable in VS Code
// Watch TypeScript infer the types!
// ====================================

// Test 1: React runtime
const reactConfig: RuntimeConfig<'react'> = {
  port: 3000,
  viteConfig: {}
};
// ✅ TypeScript knows this needs ReactConfig

// Test 2: Node runtime
const nodeConfig: RuntimeConfig<'node'> = {
  port: 4000,
  entry: './index.ts'
};
// ✅ TypeScript knows this needs NodeConfig

// Test 3: What if you make a mistake?
// const wrongConfig: RuntimeConfig<'react'> = {
//   port: 3000,
//   entry: './index.ts' // ❌ Error! 'entry' doesn't exist on ReactConfig
// };

// ====================================
// EXERCISE FOR YOU:
// 1. Try to create a FullStackConfig
// 2. Intentionally make a mistake and see what TypeScript says
// 3. Hover over types to see what TypeScript inferred
// ====================================

const fullstackConfig: RuntimeConfig<'fullstack'> = {
    frontend: {
        port: 3000,
        viteConfig: {}
    },
    backend: {
        port: 4000,
        entry: './server.ts'
    }
};
// ✅ TypeScript knows this needs FullStackConfig

// const wrongFullstackConfig: RuntimeConfig<'fullstack'> = {
//     frontend: {
//         port: 3000,
//         viteConfig: {}
//     },
//     backend: {
//         port: 4000
//         // ❌ Error! Missing 'entry' property in NodeConfig
//     }
// };

