import { SandboxSDK } from './core/SandboxSDK.js';
import { z } from 'zod';

// ====================================
// INTERACTIVE EXERCISE:
// Test validation with valid AND invalid data!
// ====================================

async function main() {
  const sdk = new SandboxSDK();

  // ====================================
  // TEST 1: Valid sandbox (should work)
  // ====================================
  
  console.log('=== Test 1: Valid Sandbox ===');
  try {
    const validSandbox = await sdk
      .createSandbox('my-valid-app')
      .withRuntime('react')
      .withConfig({ port: 3000 })
      .withTTL('24h')
      .build();
    
    console.log('✅ Success!', validSandbox.id);
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }

  // ====================================
  // TEST 2: Invalid name (too short)
  // ====================================
  
  console.log('\n=== Test 2: Invalid Name (too short) ===');
  try {
    const invalidName = await sdk
      .createSandbox('ab')  // Only 2 chars, needs 3+
      .withRuntime('react')
      .build();
    
    console.log('❌ Should have failed!');
  } catch (err) {
  if (err instanceof Error) {
    console.log("Caught:", err.message);
  } else {
    console.log("Caught unknown error:", err);
  }
}


  // ====================================
  // TEST 3: Invalid name (bad characters)
  // ====================================
  
  console.log('\n=== Test 3: Invalid Name (bad chars) ===');
  try {
    const invalidChars = await sdk
      .createSandbox('My App!')  // Uppercase and special chars not allowed
      .withRuntime('node')
      .build();
    
    console.log('❌ Should have failed!');
  } catch (error: any) {
    console.log('✅ Correctly caught error:', error.message);
  }

  // ====================================
  // TEST 4: Invalid TTL format
  // ====================================
  
  console.log('\n=== Test 4: Invalid TTL Format ===');
  try {
    const invalidTTL = await sdk
      .createSandbox('test-app')
      .withRuntime('react')
      .withTTL('24 hours')  // Should be '24h'
      .build();
    
    console.log('❌ Should have failed!');
  } catch (error: any) {
    console.log('✅ Correctly caught error:', error.message);
  }

  // ====================================
  // TEST 5: Invalid port (out of range)
  // ====================================
  
  console.log('\n=== Test 5: Invalid Port ===');
  try {
    const invalidPort = await sdk
      .createSandbox('port-test')
      .withRuntime('react')
      .withConfig({ port: 80 })  // Port must be 1000-65535
      .build();
    
    console.log('❌ Should have failed!');
  } catch (error: any) {
    console.log('✅ Correctly caught error:', error.message);
  }

  // ====================================
  // TEST 6: Missing required field (Node entry)
  // ====================================
  
  console.log('\n=== Test 6: Missing Required Field ===');
  try {
    const missingEntry = await sdk
      .createSandbox('node-test')
      .withRuntime('node')
      .withConfig({ port: 4000 } as any)  // Missing 'entry' field!
      .build();
    
    console.log('❌ Should have failed!');
  } catch (error: any) {
    console.log('✅ Correctly caught error:', error.message);
  }

  // ====================================
  // TEST 7: Valid with all fields
  // ====================================
  
  console.log('\n=== Test 7: Valid Complex Sandbox ===');
  try {
    const complexSandbox = await sdk
      .createSandbox('my-complex-app')
      .withRuntime('fullstack')
      .withConfig({
        frontend: { port: 3000 },
        backend: { port: 4000, entry: './server/index.ts' }
      })
      .withTTL('48h')
      .withRole('admin')
      .build();
    
    console.log('✅ Success! Complex sandbox created');
    console.log('   ID:', complexSandbox.id);
    console.log('   Name:', complexSandbox.name);
    console.log('   Expires:', complexSandbox.expiresAt.toLocaleString());
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

main().catch(console.error);