import { SandboxSDK } from './core/SandboxSDK.js';

// ====================================
// INTERACTIVE EXERCISE:
// Run this file and watch the types change!
// Pay attention to autocomplete as you type!
// ====================================

async function main() {
  const sdk = new SandboxSDK({
    docker: { socketPath: '/var/run/docker.sock' },
    cleanup: { enabled: true }
  });

  // ====================================
  // TEST 1: React Sandbox
  // ====================================
  
  console.log('Creating React sandbox...');
  
  const reactSandbox = await sdk
    .createSandbox('my-react-app')
    .withRuntime('react')        // ← After this, TypeScript knows it's React!
    .withConfig({ port: 3000 })  // ← TypeScript suggests ReactConfig!
    .withTTL('24h')
    .build();
  
  console.log('React Sandbox:', reactSandbox);

  // ====================================
  // TEST 2: Node Sandbox
  // ====================================
  
  console.log('\nCreating Node sandbox...');
  
  const nodeSandbox = await sdk
    .createSandbox('my-api-server')
    .withRuntime('node')
    .withConfig({ 
      port: 4000, 
      entry: './server.ts'       // ← TypeScript knows 'entry' is needed!
    })
    .withTTL('12h')
    .build();
  
  console.log('Node Sandbox:', nodeSandbox);

  // ====================================
  // TEST 3: Fullstack Sandbox
  // ====================================
  
  console.log('\nCreating Fullstack sandbox...');
  
  const fullstackSandbox = await sdk
    .createSandbox('my-fullstack-app')
    .withRuntime('fullstack')
    .withConfig({
      frontend: { port: 3000 },
      backend: { port: 4000, entry: './api/index.ts' }
    })
    .build();
  
  console.log('Fullstack Sandbox:', fullstackSandbox);

  const sandbox = await sdk
  .createSandbox('test')
  .withRuntime('react')
  .withMemory('2GB')  // ← Your new method!
  .build();

    console.log('Sandbox with Memory:', sandbox);

  // ====================================
  // TEST 4: What happens if you make a mistake?
  // Uncomment these to see TypeScript errors:
  // ====================================
  
//   const wrongSandbox = await sdk
//     .createSandbox('wrong')
//     .withRuntime('react')
//     .withConfig({ 
//       entry: './index.ts'  // ❌ Error! React doesn't have 'entry'
//     })
//     .build();

  const noRuntime = await sdk
    .createSandbox('no-runtime')
    .build();  // ❌ Runtime error: "Runtime is required!"

    console.log('No Runtime Sandbox:', noRuntime);
}

main().catch(console.error);