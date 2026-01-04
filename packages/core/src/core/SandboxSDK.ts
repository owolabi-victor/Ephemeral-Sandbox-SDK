// path: packages/core/src/core/SandboxSDK.ts
// ====================================
// The main SDK class that users import
// This is the "entry point" to your SDK
// ====================================

import { SandboxBuilder } from '../builders/SandboxBuilder.js';
import { DockerManager } from '../docker/DockerManager.js';


export interface SandboxSDKConfig {
  docker?: {
    socketPath: string;
  };
  storage?: 'memory' | 'file';
  cleanup?: {
    enabled: boolean;
    interval?: string;
  };
}

interface ResolvedSandboxSDKConfig {
  docker: {
    socketPath: string;
  };
  storage: 'memory' | 'file';
  cleanup: {
    enabled: boolean;
    interval: string;
  };
}


export class SandboxSDK {
  private config: ResolvedSandboxSDKConfig;
  private dockerManager: DockerManager;

  constructor(config: SandboxSDKConfig = {}) {
    // Set defaults
    this.config = {
      docker: config.docker || { socketPath: '/var/run/docker.sock' },
      storage: config.storage || 'memory',
      cleanup: {
        enabled: config.cleanup?.enabled ?? true,
        interval: config.cleanup?.interval || '5m'
      }
    };

    // Initialize Docker manager
    this.dockerManager = new DockerManager(this.config.docker.socketPath);
  }

  // ====================================
  // THE MAIN METHOD: createSandbox
  // This returns a builder that users can chain methods on
  // ====================================
  
  createSandbox(name: string): SandboxBuilder<never> {
    // Start with a builder that has NO runtime type yet
     return new SandboxBuilder(name, this.dockerManager);
  }

  async healthCheck(): Promise<boolean> {
    return this.dockerManager.ping();
  }

  async listSandboxes() {
    return this.dockerManager.listSandboxContainers();
  }

  // In future sessions, we'll add:
  // - listSandboxes()
  // - getSandbox(id)
  // - destroySandbox(id)
}