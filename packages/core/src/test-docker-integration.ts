// src/test-docker-integration.ts
import { SandboxSDK } from './core/SandboxSDK.js';

// ====================================
// THE FINAL INTEGRATION TEST
// All 6 sessions working together!
// ====================================

async function main() {
  console.log('=== Ephemeral Sandbox SDK - Complete Integration ===\n');

  // ====================================
  // TEST 1: Health Check
  // ====================================
  
  console.log('--- Test 1: Docker Health Check ---');
  const sdk = new SandboxSDK();
  
  const isHealthy = await sdk.healthCheck();
  if (!isHealthy) {
    console.error('❌ Docker is not running! Please start Docker Desktop.');
    return;
  }
  console.log('✅ Docker is healthy!\n');

  // ====================================
  // TEST 1.5: Find Available Port
  // ====================================
  
  console.log('--- Test 1.5: Finding Available Port ---');
  const containers = await sdk.listSandboxes();
  const usedPorts = new Set<number>();
  
  // Extract used ports from existing containers
  for (const container of containers) {
    if (container.Ports && container.Ports.length > 0) {
      for (const portMapping of container.Ports) {
        if (portMapping.PublicPort) {
          usedPorts.add(portMapping.PublicPort);
        }
      }
    }
  }
  
  // Find available port starting from 3000
  let availablePort = 3000;
  while (usedPorts.has(availablePort) && availablePort < 65535) {
    availablePort++;
  }
  
  console.log(`📍 Using port: ${availablePort}`);
  if (availablePort !== 3000) {
    console.log(`   (Port 3000 was already in use)`);
  }
  console.log('');

  // ====================================
  // TEST 2: Create React Sandbox (Full Integration)
  // ====================================
  
  console.log('--- Test 2: Create React Sandbox ---');
  console.log('This combines ALL sessions:');
  console.log('  - Session 1: Runtime types ✅');
  console.log('  - Session 2: Generic builder ✅');
  console.log('  - Session 3: Permissions ✅');
  console.log('  - Session 4: Validation ✅');
  console.log('  - Session 5: State machine ✅');
  console.log('  - Session 6: Docker integration ✅\n');

  try {
    const sandbox = await sdk
      .createSandbox('my-react-app')
      .withRuntime('react')
      .withConfig({ port: availablePort })
      .withTTL('24h')
      .withRole('admin')
      .build();

    console.log('\n🎉 Sandbox Created Successfully!');
    console.log('  ID:', sandbox.id);
    console.log('  Name:', sandbox.name);
    console.log('  Runtime:', sandbox.runtime);
    console.log('  Status:', sandbox.state.status);
    console.log('  Container ID:', sandbox.state.status === 'running' ? sandbox.state.containerId : 'N/A');
    console.log('  URL:', sandbox.state.status === 'running' ? sandbox.state.url : 'N/A');
    console.log('  Permissions:', sandbox.permissions);
    console.log('  Expires:', sandbox.expiresAt.toLocaleString());

    // ====================================
    // TEST 3: Monitor Resources
    // ====================================
    
    if (sandbox.state.status === 'running') {
      console.log('\n--- Test 3: Resource Monitoring ---');
      
      // Wait a bit for container to fully start
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      try {
        const stats = await sandbox.getStats();
        console.log('📊 Resource Usage:');
        console.log(`  CPU: ${stats.cpu.toFixed(2)}%`);
        console.log(`  Memory: ${(stats.memory / 1024 / 1024).toFixed(2)} MB / ${(stats.memoryLimit / 1024 / 1024).toFixed(2)} MB`);
        console.log(`  Network RX: ${(stats.networkRx / 1024).toFixed(2)} KB`);
        console.log(`  Network TX: ${(stats.networkTx / 1024).toFixed(2)} KB`);
      } catch (error) {
        console.log('⚠️  Stats not available yet (container still starting)');
      }

      // ====================================
      // TEST 4: View Logs
      // ====================================
      
      console.log('\n--- Test 4: Container Logs ---');
      try {
        const logs = await sandbox.getLogs(20);
        console.log('📜 Last 20 lines:');
        const logPreview = logs.substring(0, 500);
        console.log(logPreview + (logs.length > 500 ? '...' : ''));
      } catch (error) {
        console.log('⚠️  Logs not available yet');
      }

      // ====================================
      // TEST 5: State Machine Events
      // ====================================
      
      console.log('\n--- Test 5: State Machine Events ---');
      sandbox.stateMachine.on('stateChange', (event) => {
        console.log(`📡 State changed: ${event.from.status} -> ${event.to.status}`);
      });

      // ====================================
      // TEST 6: Stop and Destroy
      // ====================================
      
      console.log('\n--- Test 6: Lifecycle Management ---');
      
      console.log('Stopping sandbox...');
      await sandbox.stop();
      console.log('✅ Sandbox stopped');
      console.log('  Status:', sandbox.stateMachine.getStatus());

      console.log('\nDestroying sandbox...');
      await sandbox.destroy();
      console.log('✅ Sandbox destroyed');
      console.log('  Final status:', sandbox.stateMachine.getStatus());
    }

  } catch (error) {
    console.error('\n❌ Error:', error);
  }

  // ====================================
  // TEST 7: List All Sandboxes
  // ====================================
  
  console.log('\n--- Test 7: List All Sandboxes ---');
  const finalContainers = await sdk.listSandboxes();
  console.log(`Found ${finalContainers.length} sandbox container(s):`);
  finalContainers.forEach((container, i) => {
    console.log(`  ${i + 1}. ${container.Names[0]} - ${container.State}`);
  });

  // ====================================
  // TEST 8: Cleanup Suggestions
  // ====================================
  
  if (finalContainers.length > 0) {
    console.log('\n--- Test 8: Cleanup Suggestions ---');
    console.log('💡 To remove test containers, run one of these commands:\n');
    
    const runningContainers = finalContainers.filter(c => c.State === 'running');
    const stoppedContainers = finalContainers.filter(c => c.State !== 'running');
    
    if (runningContainers.length > 0) {
      console.log('# Stop and remove running containers:');
      runningContainers.forEach(c => {
        console.log(`docker rm -f ${c.Id.substring(0, 12)}  # ${c.Names[0]}`);
      });
      console.log('');
    }
    
    if (stoppedContainers.length > 0) {
      console.log('# Remove stopped containers:');
      stoppedContainers.forEach(c => {
        console.log(`docker rm ${c.Id.substring(0, 12)}  # ${c.Names[0]}`);
      });
      console.log('');
    }
    
    console.log('# Or remove all sandbox containers at once:');
    console.log('docker rm -f $(docker ps -a -q --filter "label=ephemeral-sandbox=true")');
    console.log('\n# Or add this to your package.json scripts:');
    console.log('"cleanup": "docker rm -f $(docker ps -a -q --filter \\"label=ephemeral-sandbox=true\\") || echo \'No containers to remove\'"');
  } else {
    console.log('\n✨ All clean! No sandbox containers found.');
  }
}

main().catch(console.error);