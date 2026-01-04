// src/docker/DockerManager.ts
// ====================================
// DOCKER MANAGER: Wrapper around Dockerode
// Provides type-safe Docker operations
// ====================================

import Docker from 'dockerode';
import type { RuntimeType } from '../types/runtime.types.js';
import { EventEmitter } from 'events';

export interface ContainerConfig {
  name: string;
  runtime: RuntimeType;
  memory: string;      // e.g., '2GB'
  cpuShares: number;   // 1024 = 1 CPU
  port: number;
}

export interface ContainerStats {
  cpu: number;        // Percentage
  memory: number;     // Bytes
  memoryLimit: number; // Bytes
  networkRx: number;  // Bytes received
  networkTx: number;  // Bytes transmitted
}

export class DockerManager extends EventEmitter {
  private docker: Docker;

  constructor(socketPath: string = '/var/run/docker.sock') {
    super();
    this.docker = new Docker({ socketPath });
  }

  // ====================================
  // GET IMAGE NAME FOR RUNTIME
  // ====================================
  
  private getImageForRuntime(runtime: RuntimeType): string {
    const images = {
      react: 'node:20-alpine',
      node: 'node:20-alpine',
      fullstack: 'node:20-alpine',
      python: 'python:3.11-alpine'
    };
    return images[runtime];
  }

  // ====================================
  // PULL IMAGE (with progress tracking)
  // ====================================
  
  async pullImage(imageName: string): Promise<void> {
    console.log(`📦 Pulling image: ${imageName}`);
    
    return new Promise((resolve, reject) => {
      this.docker.pull(imageName, (err: any, stream: any) => {
        if (err) {
          reject(err);
          return;
        }

        // Track progress
        this.docker.modem.followProgress(
          stream,
          (err: any) => {
            if (err) {
              reject(err);
            } else {
              console.log(`✅ Image pulled: ${imageName}`);
              resolve();
            }
          },
          (event: any) => {
            // Progress event
            if (event.status === 'Downloading' || event.status === 'Extracting') {
              this.emit('imagePullProgress', {
                image: imageName,
                status: event.status,
                progress: event.progressDetail
              });
            }
          }
        );
      });
    });
  }

  // ====================================
  // CREATE CONTAINER
  // ====================================
  
  async createContainer(config: ContainerConfig): Promise<Docker.Container> {
    const image = this.getImageForRuntime(config.runtime);
    
    // Pull image if not exists
    try {
      await this.docker.getImage(image).inspect();
      console.log(`✅ Image already exists: ${image}`);
    } catch (error) {
      await this.pullImage(image);
    }

    // Parse memory limit
    const memoryBytes = this.parseMemory(config.memory);

    // Create container
    console.log(`🔨 Creating container: ${config.name}`);
    
    const container = await this.docker.createContainer({
      name: config.name,
      Image: image,
      
      // Command to run - keeps container alive for demo purposes
      // In production, this would mount a real app directory
      Cmd: this.getStartCommand(config.runtime),
      
      // Environment variables
      Env: [
        `PORT=${config.port}`,
        'NODE_ENV=development'
      ],
      
      // Working directory
      WorkingDir: '/app',
      
      // Expose ports
      ExposedPorts: {
        [`${config.port}/tcp`]: {}
      },
      
      // Host configuration
      HostConfig: {
        // Memory limit
        Memory: memoryBytes,
        
        // CPU shares (1024 = 1 CPU)
        CpuShares: config.cpuShares,
        
        // Port mapping
        PortBindings: {
          [`${config.port}/tcp`]: [{ HostPort: config.port.toString() }]
        },
        
        // Auto-remove on stop
        AutoRemove: false,
        
        // Network mode
        NetworkMode: 'bridge'
      },
      
      // Labels for identification
      Labels: {
        'ephemeral-sandbox': 'true',
        'sandbox-runtime': config.runtime
      }
    });

    console.log(`✅ Container created: ${container.id}`);
    this.emit('containerCreated', { id: container.id, name: config.name });
    
    return container;
  }

  // ====================================
  // START CONTAINER
  // ====================================
  
  async startContainer(container: Docker.Container): Promise<void> {
    console.log(`▶️  Starting container: ${container.id.substring(0, 12)}`);
    
    try {
      await container.start();
      console.log(`✅ Container started`);
      this.emit('containerStarted', { id: container.id });
    } catch (error: any) {
      // Handle "container already started" error
      if (error.statusCode === 304) {
        console.log('ℹ️  Container is already started');
        return;
      }
      throw error;
    }
  }

  // ====================================
  // STOP CONTAINER
  // ====================================
  
  async stopContainer(container: Docker.Container, timeout: number = 10): Promise<void> {
    console.log(`⏸️  Stopping container: ${container.id.substring(0, 12)}`);
    
    try {
      // Check container state first
      const inspect = await container.inspect();
      
      if (!inspect.State.Running) {
        console.log('ℹ️  Container is already stopped');
        return;
      }
      
      await container.stop({ t: timeout });
      console.log(`✅ Container stopped`);
      this.emit('containerStopped', { id: container.id });
    } catch (error: any) {
      // Handle "already stopped" error gracefully
      if (error.statusCode === 304 || error.reason === 'container already stopped') {
        console.log('ℹ️  Container was already stopped');
        return;
      }
      throw error;
    }
  }

  // ====================================
  // REMOVE CONTAINER
  // ====================================
  
  async removeContainer(container: Docker.Container): Promise<void> {
    console.log(`🗑️  Removing container: ${container.id.substring(0, 12)}`);
    
    try {
      // Check if container exists and is stopped
      const inspect = await container.inspect();
      
      if (inspect.State.Running) {
        console.log('ℹ️  Stopping container before removal');
        await this.stopContainer(container);
      }
      
      await container.remove({ force: true });
      console.log(`✅ Container removed`);
      this.emit('containerRemoved', { id: container.id });
    } catch (error: any) {
      // Handle "no such container" error
      if (error.statusCode === 404) {
        console.log('ℹ️  Container already removed');
        return;
      }
      throw error;
    }
  }

  // ====================================
  // GET CONTAINER STATS
  // ====================================
  
  async getContainerStats(container: Docker.Container): Promise<ContainerStats> {
    try {
      // Check if container is running first
      const inspect = await container.inspect();
      if (!inspect.State.Running) {
        throw new Error('Container is not running');
      }

      const stats = await container.stats({ stream: false });
      
      // Calculate CPU percentage
      const cpuDelta = stats.cpu_stats.cpu_usage.total_usage - 
                       (stats.precpu_stats.cpu_usage?.total_usage || 0);
      const systemDelta = stats.cpu_stats.system_cpu_usage - 
                          (stats.precpu_stats.system_cpu_usage || 0);
      
      let cpuPercent = 0;
      if (systemDelta > 0 && cpuDelta > 0) {
        cpuPercent = (cpuDelta / systemDelta) * (stats.cpu_stats.online_cpus || 1) * 100;
      }

      // Memory stats
      const memoryUsage = stats.memory_stats.usage || 0;
      const memoryLimit = stats.memory_stats.limit || 0;

      // Network stats
      let networkRx = 0;
      let networkTx = 0;
      if (stats.networks) {
        for (const network of Object.values(stats.networks)) {
          networkRx += (network as any).rx_bytes || 0;
          networkTx += (network as any).tx_bytes || 0;
        }
      }

      return {
        cpu: Math.round(cpuPercent * 100) / 100,
        memory: memoryUsage,
        memoryLimit: memoryLimit,
        networkRx,
        networkTx
      };
    } catch (error: any) {
      // Return zeros if stats aren't available
      console.warn('⚠️  Could not get container stats:', error.message);
      return {
        cpu: 0,
        memory: 0,
        memoryLimit: 0,
        networkRx: 0,
        networkTx: 0
      };
    }
  }

  // ====================================
  // GET CONTAINER LOGS
  // ====================================
  
  async getContainerLogs(container: Docker.Container, tail: number = 100): Promise<string> {
    try {
      const logs = await container.logs({
        stdout: true,
        stderr: true,
        tail
      });
      
      return logs.toString();
    } catch (error: any) {
      console.warn('⚠️  Could not get container logs:', error.message);
      return 'No logs available';
    }
  }

  // ====================================
  // HELPER METHODS
  // ====================================
  
  private parseMemory(memory: string): number {
    const units: { [key: string]: number } = {
      'B': 1,
      'KB': 1024,
      'MB': 1024 * 1024,
      'GB': 1024 * 1024 * 1024
    };

    const match = memory.match(/^(\d+(?:\.\d+)?)\s*([A-Z]+)$/i);
    if (!match) {
      throw new Error(`Invalid memory format: ${memory}. Use format like '2GB' or '512MB'`);
    }

    const [, amount, unit] = match;
    const multiplier = units[unit.toUpperCase()];
    
    if (!multiplier) {
      throw new Error(`Unknown memory unit: ${unit}. Use B, KB, MB, or GB`);
    }

    return parseFloat(amount) * multiplier;
  }

  private getStartCommand(runtime: RuntimeType): string[] {
    // For demo purposes, create a simple long-running process
    // In production, you would mount a real application directory
    const commands = {
      react: [
        'sh', 
        '-c', 
        `mkdir -p /app && cd /app && 
         echo '{"name":"sandbox-react","version":"1.0.0","scripts":{"start":"node server.js"}}' > package.json && 
         echo 'const http = require("http"); const server = http.createServer((req, res) => { res.writeHead(200); res.end("React Sandbox Running!"); }); server.listen(3000, () => console.log("Server running on port 3000"));' > server.js && 
         node server.js`
      ],
      node: [
        'sh',
        '-c',
        `mkdir -p /app && cd /app && 
         echo '{"name":"sandbox-node","version":"1.0.0"}' > package.json && 
         echo 'const http = require("http"); const server = http.createServer((req, res) => { res.writeHead(200); res.end("Node Sandbox Running!"); }); server.listen(3000, () => console.log("Server running on port 3000"));' > server.js && 
         node server.js`
      ],
      fullstack: [
        'sh',
        '-c',
        `mkdir -p /app && cd /app && 
         echo '{"name":"sandbox-fullstack","version":"1.0.0"}' > package.json && 
         echo 'const http = require("http"); const server = http.createServer((req, res) => { res.writeHead(200); res.end("Fullstack Sandbox Running!"); }); server.listen(3000, () => console.log("Server running on port 3000"));' > server.js && 
         node server.js`
      ],
      python: [
        'sh',
        '-c',
        `mkdir -p /app && cd /app && 
         echo 'from http.server import HTTPServer, BaseHTTPRequestHandler
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"Python Sandbox Running!")
HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()' > app.py && 
         python app.py`
      ]
    };
    return commands[runtime];
  }

  // ====================================
  // HEALTH CHECK
  // ====================================
  
  async ping(): Promise<boolean> {
    try {
      await this.docker.ping();
      return true;
    } catch (error) {
      return false;
    }
  }

  // ====================================
  // LIST ALL SANDBOX CONTAINERS
  // ====================================
  
  async listSandboxContainers(): Promise<Docker.ContainerInfo[]> {
    const containers = await this.docker.listContainers({
      all: true,
      filters: {
        label: ['ephemeral-sandbox=true']
      }
    });
    
    return containers;
  }
}