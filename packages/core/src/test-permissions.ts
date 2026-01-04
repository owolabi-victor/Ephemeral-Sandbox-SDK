// packages/core/src/test-permissions.ts
import { SandboxSDK } from './core/SandboxSDK.js';
import { canPerform } from './types/permission.types.js';

// ====================================
// INTERACTIVE EXERCISE:
// Test the permission system!
// ====================================

async function main() {
  const sdk = new SandboxSDK();

  // ====================================
  // TEST 1: Default permissions (user role)
  // ====================================
  
  console.log('=== Test 1: Default Permissions ===');
  const defaultSandbox = await sdk
    .createSandbox('default-app')
    .withRuntime('react')
    .build();
  
  console.log('Permissions:', defaultSandbox.permissions);
  
  // Use permissions in your code:
  if (defaultSandbox.permissions.canStart) {
    console.log('✅ User CAN start sandbox');
  }
  
  if (defaultSandbox.permissions.canDelete) {
    console.log('✅ User CAN delete sandbox');
  } else {
    console.log('❌ User CANNOT delete sandbox');
  }

  // ====================================
  // TEST 2: Admin role (full permissions)
  // ====================================
  
  console.log('\n=== Test 2: Admin Role ===');
  const adminSandbox = await sdk
    .createSandbox('admin-app')
    .withRuntime('node')
    .withRole('admin')  // ← NEW METHOD!
    .build();
  
  console.log('Admin Permissions:', adminSandbox.permissions);
  
  if (adminSandbox.permissions.canDelete) {
    console.log('✅ Admin CAN delete sandbox');
  }

  // ====================================
  // TEST 2.5: Check canPerform before build
  // ====================================
  const builder = sdk
  .createSandbox('my-app')
  .withRuntime('node')
  .withRole('user');

// Check permissions BEFORE building
if (builder.canPerform('delete')) {
  console.log('❤️ Can delete!');
} else {
  console.log('💍 Cannot delete!');  // This will print!
}

// Then build
const sandbox = await builder.build();

  // ====================================
  // TEST 3: Guest role (restricted)
  // ====================================
  
  console.log('\n=== Test 3: Guest Role ===');
  const guestSandbox = await sdk
    .createSandbox('guest-app')
    .withRuntime('react')
    .withRole('guest')  // ← Very restricted!
    .build();
  
  console.log('Guest Permissions:', guestSandbox.permissions);
  
  if (!guestSandbox.permissions.canStart) {
    console.log('❌ Guest CANNOT start sandbox');
  }
  
  if (guestSandbox.permissions.canLogs) {
    console.log('✅ Guest CAN view logs');
  }

  // ====================================
  // TEST 4: Custom permissions
  // ====================================
  
  console.log('\n=== Test 4: Custom Permissions ===');
  const customSandbox = await sdk
    .createSandbox('custom-app')
    .withRuntime('fullstack')
    .withPermissions({
      canStart: true,
      canStop: false,    // Explicitly deny stop
      canDelete: true,   // But allow delete!
      canExport: true
    })
    .build();
  
  console.log('Custom Permissions:', customSandbox.permissions);

  

  // ====================================
  // TEST 5: Type safety check
  // Uncomment to see TypeScript errors:
  // ====================================
  
  // const wrongPermission = await sdk
  //   .createSandbox('wrong')
  //   .withRuntime('react')
  //   .withPermissions({
  //     canFly: true  // ❌ Error! 'canFly' doesn't exist
  //   })
  //   .build();

  console.log('\n=== Test 5: Using canPerform() Helper ===');
  
  const userSandbox = await sdk
    .createSandbox('user-app')
    .withRuntime('node')
    .withRole('user')
    .build();
  
  // Now use the helper function to check permissions:
  if (canPerform(userSandbox.permissions, 'delete')) {
    console.log('✅ User CAN delete sandbox');
  } else {
    console.log('❌ User CANNOT delete sandbox');
  }
  
  if (canPerform(userSandbox.permissions, 'start')) {
    console.log('✅ User CAN start sandbox');
  }
  
  if (canPerform(userSandbox.permissions, 'logs')) {
    console.log('✅ User CAN view logs');
  }
}

main().catch(console.error);