// src/builders/SandboxBuilder.ts
// ====================================
// BEGINNER EXPLANATION:
// This is a "generic class" - it works with any RuntimeType
// The <TRuntime> is like a variable for TYPES (not values)
// ====================================

import type { RuntimeConfig } from '../types/sandbox.types.js';
import type { RuntimeType } from '../types/runtime.types.js';
import type { SandboxPermissions, createPermissions, SandboxActions } from '../types/permission.types.js';
import { CreateSandboxSchema, EmailSchema, EnvironmentSchema } from '../validation/sandbox.schemas.js';
import { isSandboxID, isValidTTL } from '../utils/type-guards.js';
import type { SandboxID } from '../types/identifier.types.js';
import { z } from 'zod';
import type { CreatingState, RunningState, StoppingState, ErrorState, StoppedState, DestroyedState } from '../types/state.types.js';
import { StateMachine } from '../core/StateMachine.js';
import { DockerManager } from '../docker/DockerManager.js';
import Docker from 'dockerode';

// Read this as: "SandboxBuilder works with SOME runtime type"
export class SandboxBuilder<TRuntime extends RuntimeType> {
  private name: string;
  private runtime?: TRuntime;
  private ttl?: string;
  private config?: RuntimeConfig<TRuntime>;
  private memory?: string;
  private permissions?: SandboxPermissions;
  private ownerEmail?: string;
  private environment?: string;
  private dockerManager?: DockerManager;

  // ====================================
  // Constructor - called when you do: new SandboxBuilder('my-app')
  // ====================================
  constructor(name: string, dockerManager?: DockerManager) {
    this.name = name;
    this.dockerManager = dockerManager;
  }

  // ====================================
  // THE MAGIC METHOD #1: withRuntime
  // This is where generics get POWERFUL
  // ====================================
  
  withRuntime<TNewRuntime extends RuntimeType>(
    runtime: TNewRuntime
  ): SandboxBuilder<TNewRuntime> {
    // @ts-expect-error - We're changing types on purpose
    this.runtime = runtime;
    // @ts-expect-error
    return this as SandboxBuilder<TNewRuntime>;
  }

  // ====================================
  // THE MAGIC METHOD #2: withConfig
  // Notice: RuntimeConfig<TRuntime>
  // This uses the conditional type from Session 1!
  // ====================================
  
  withConfig(config: RuntimeConfig<TRuntime>): this {
    this.config = config;
    return this;
  }

  // ====================================
  // METHOD #3: withTTL (simpler, no generics)
  // ====================================
  
  withTTL(ttl: string): this {
    this.ttl = ttl;
    return this;
  }

  withMemory(amount: string): this {
    this.memory = amount;
    return this;
  }

  // ====================================
  // PERMISSION METHODS
  // ====================================

  withPermissions(permissions: Partial<SandboxPermissions>): this {
    this.permissions = {
      canStart: permissions.canStart ?? true,
      canStop: permissions.canStop ?? true,
      canRestart: permissions.canRestart ?? true,
      canDelete: permissions.canDelete ?? false,
      canExport: permissions.canExport ?? true,
      canLogs: permissions.canLogs ?? true,
    };
    return this;
  }

  withOwnerEmail(email: string): this {
    EmailSchema.parse(email);
    this.ownerEmail = email;
    return this;
  }

  withEnvironment(env: z.infer<typeof EnvironmentSchema>): this {
    EnvironmentSchema.parse(env);
    this.environment = env;
    return this;
  }

  withRole(role: 'admin' | 'user' | 'guest'): this {
    switch (role) {
      case 'admin':
        this.permissions = {
          canStart: true,
          canStop: true,
          canRestart: true,
          canDelete: true,
          canExport: true,
          canLogs: true,
        };
        break;
      case 'user':
        this.permissions = {
          canStart: true,
          canStop: true,
          canRestart: true,
          canDelete: false,
          canExport: true,
          canLogs: true,
        };
        break;
      case 'guest':
        this.permissions = {
          canStart: false,
          canStop: false,
          canRestart: false,
          canDelete: false,
          canExport: false,
          canLogs: true,
        };
        break;
    }
    return this;
  }

  canPerform(action: keyof SandboxActions): boolean {
    const permKey = `can${action.charAt(0).toUpperCase()}${action.slice(1)}`;
    return this.permissions?.[permKey as keyof SandboxPermissions] ?? false;
  }

  // ====================================
  // BUILD METHOD - Creates the sandbox
  // ====================================
  
  async build() {
    if (!this.runtime) {
      throw new Error('Runtime is required! Call .withRuntime() first');
    }

    // ====================================
    // RUNTIME VALIDATION WITH ZOD
    // ====================================
    
    try {
      const validated = CreateSandboxSchema.parse({
        name: this.name,
        runtime: this.runtime,
        ttl: this.ttl || '24h',
        config: this.config
      });

      console.log('✅ Validation passed!', validated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error('❌ Validation failed:');
        error.issues.forEach(err => {
          console.error(`  - ${err.path.join('.')}: ${err.message}`);
        });
        throw new Error('Invalid sandbox configuration');
      }
      throw error;
    }

    // ====================================
    // GENERATE TYPE-SAFE ID
    // ====================================
    
    const randomId = Math.random().toString(36).substring(2, 9);
    const sandboxId: SandboxID = `sb-${randomId}`;
    const containerName = `sandbox_${this.name}_${this.runtime}_${randomId}`;
    
    if (!isSandboxID(sandboxId)) {
      throw new Error('Generated invalid sandbox ID');
    }

    // Default permissions if not set
    if (!this.permissions) {
      this.permissions = {
        canStart: true,
        canStop: true,
        canRestart: true,
        canDelete: false,
        canExport: true,
        canLogs: true,
      };
    }

    const now = new Date();
    const expiresAt = new Date(now);

    if (!isValidTTL(this.ttl || '24h')) {
      throw new Error('Invalid TTL format. Use format: "24h"');
    }

    const ttlHours = parseInt(this.ttl?.replace('h', '') || '24');
    expiresAt.setHours(expiresAt.getHours() + ttlHours);

    // ====================================
    // CREATE STATE MACHINE
    // ====================================

    const initialState: CreatingState = {
      status: 'creating',
      containerId: null,
      progress: 0,
      startedAt: now
    };

    const stateMachine = new StateMachine(initialState);

    // ====================================
    // CREATE DOCKER CONTAINER (if Docker manager provided)
    // ====================================
    
    let container: Docker.Container | undefined;
    let containerUrl: string = 'http://localhost:3000';

    if (this.dockerManager) {
      try {
        // Update progress: 10%
        stateMachine.updateProgress(10);

        // Get port from config
        const port = this.getPortFromConfig();

        // Create container
        container = await this.dockerManager.createContainer({
          name: containerName,
          runtime: this.runtime,
          memory: '2GB',
          cpuShares: 1024,
          port
        });

        // Update progress: 50%
        stateMachine.updateProgress(50);

        // Start container
        await this.dockerManager.startContainer(container);

        // Update progress: 80%
        stateMachine.updateProgress(80);

        // Wait for container to be ready (simplified)
        await this.waitForContainer(container, 5000);

        // Transition to running state
        const runningState: RunningState = {
          status: 'running',
          containerId: container.id,
          progress: 100,
          startedAt: now,
          readyAt: new Date(),
          uptime: 0,
          url: `http://localhost:${port}`
        };

        stateMachine.transition(runningState);
        containerUrl = `http://localhost:${port}`;

        console.log('✅ Sandbox is running!');
      } catch (error) {
        // Transition to error state
        const errorState: ErrorState = {
          status: 'error',
          containerId: container?.id || null,
          progress: stateMachine.getState().progress,
          startedAt: now,
          failedAt: new Date(),
          error: error instanceof Error ? error : new Error(String(error))
        };

        stateMachine.transition(errorState);
        throw error;
      }
    } else {
      // No Docker - simulate for testing
      console.log('⚠️  No Docker manager - simulating container creation');

      // Simulate container creation with progress updates
      setTimeout(() => {
        const runningState: RunningState = {
          status: 'running',
          containerId: `cnt-simulated-${randomId}`,
          progress: 100,
          startedAt: now,
          readyAt: new Date(),
          uptime: 0,
          url: containerUrl
        };
        
        stateMachine.transition(runningState);
      }, 1000);
    }

    // ====================================
    // RETURN SANDBOX OBJECT
    // ====================================

    return {
      id: sandboxId,
      name: this.name,
      runtime: this.runtime,
      ownerEmail: this.ownerEmail || null,
      environment: this.environment || null,
      ttl: this.ttl || '24h',
      config: this.config,
      permissions: this.permissions,
      state: stateMachine.getState(),
      stateMachine,
      container,
      dockerManager: this.dockerManager,
      createdAt: now,
      expiresAt: expiresAt,
      
      // Helper methods
      getStats: async () => {
        if (!container || !this.dockerManager) {
          throw new Error('No container to get stats from');
        }
        return this.dockerManager.getContainerStats(container);
      },
      
      getLogs: async (tail: number = 100) => {
        if (!container || !this.dockerManager) {
          throw new Error('No container to get logs from');
        }
        return this.dockerManager.getContainerLogs(container, tail);
      },
      
      stop: async () => {
        if (!container || !this.dockerManager) {
          throw new Error('No container to stop');
        }
        
        const stoppingState: StoppingState = {
          status: 'stopping',
          containerId: container.id,
          progress: 75,
          startedAt: now,
          readyAt: (stateMachine.getState() as RunningState).readyAt,
          stoppingAt: new Date()
        };
        
        stateMachine.transition(stoppingState);
        await this.dockerManager.stopContainer(container);
        
        const stoppedState: StoppedState = {
          status: 'stopped',
          containerId: container.id,
          progress: 0,
          startedAt: now,
          readyAt: (stateMachine.getState() as any).readyAt,
          stoppedAt: new Date()
        };
        
        stateMachine.transition(stoppedState);
      },
      
      destroy: async () => {
        if (!container || !this.dockerManager) {
          throw new Error('No container to destroy');
        }
        
        await this.dockerManager.removeContainer(container);
        
        const destroyedState: DestroyedState = {
          status: 'destroyed',
          containerId: container.id,
          progress: 0,
          startedAt: now,
          destroyedAt: new Date()
        };
        
        stateMachine.transition(destroyedState);
      }
    };
  }

  // ====================================
  // HELPER METHODS
  // ====================================
  
  private getPortFromConfig(): number {
    if (!this.config) {
      return 3000;
    }

    if (this.runtime === 'react' || this.runtime === 'node') {
      return (this.config as any).port || 3000;
    }

    if (this.runtime === 'fullstack') {
      return (this.config as any).frontend?.port || 3000;
    }

    return 3000;
  }

  private async waitForContainer(container: Docker.Container, timeout: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, timeout);
    });
  }
}