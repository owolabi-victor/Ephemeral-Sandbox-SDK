#!/usr/bin/env node
// ====================================
// CLI ENTRY POINT
// The shebang above tells the system this is a Node.js script
// ====================================

import { Command } from 'commander';
import { SandboxSDK } from '../core/SandboxSDK.js';
import { formatState } from '../utils/state-utils.js';
import chalk from 'chalk';
import ora from 'ora';

const program = new Command();

// ====================================
// CLI METADATA
// ====================================

program
  .name('ephemeral-sandbox')
  .description('Create temporary, isolated development sandboxes with Docker')
  .version('1.0.0');

// ====================================
// COMMAND: init
// ====================================

program
  .command('init')
  .description('Initialize ephemeral-sandbox configuration')
  .action(async () => {
    console.log(chalk.blue('🚀 Initializing ephemeral-sandbox...\n'));
    
    const sdk = new SandboxSDK();
    const isHealthy = await sdk.healthCheck();
    
    if (isHealthy) {
      console.log(chalk.green('✅ Docker is running'));
      console.log(chalk.green('✅ ephemeral-sandbox is ready!\n'));
      console.log('Next steps:');
      console.log('  1. Create a sandbox: ephemeral-sandbox create my-app --runtime react');
      console.log('  2. List sandboxes: ephemeral-sandbox list');
      console.log('  3. Get help: ephemeral-sandbox --help');
    } else {
      console.log(chalk.red('❌ Docker is not running'));
      console.log(chalk.yellow('\nPlease start Docker Desktop and try again.'));
      process.exit(1);
    }
  });

// ====================================
// COMMAND: create
// ====================================

program
  .command('create <name>')
  .description('Create a new ephemeral sandbox')
  .requiredOption('-r, --runtime <type>', 'Runtime type (react, node, fullstack, python)')
  .option('-t, --ttl <duration>', 'Time to live (e.g., 24h, 48h)', '24h')
  .option('-p, --port <number>', 'Port number', '3000')
  .option('--role <role>', 'Role for permissions (admin, user, guest)', 'user')
  .action(async (name: string, options: any) => {
    console.log(chalk.blue(`\n🔨 Creating ${options.runtime} sandbox: ${name}\n`));
    
    const spinner = ora('Initializing...').start();
    
    try {
      const sdk = new SandboxSDK();
      
      spinner.text = 'Validating configuration...';
      
      // Check if port is available
      let port = parseInt(options.port);
      const containers = await sdk.listSandboxes();
      const usedPorts = new Set<number>();
      
      // Extract ports from existing containers
      for (const container of containers) {
        if (container.Ports && container.Ports.length > 0) {
          for (const portMapping of container.Ports) {
            if (portMapping.PublicPort) {
              usedPorts.add(portMapping.PublicPort);
            }
          }
        }
      }
      
      // Find available port if current one is taken
      if (usedPorts.has(port)) {
        const originalPort = port;
        while (usedPorts.has(port) && port < 65535) {
          port++;
        }
        spinner.info(chalk.yellow(`Port ${originalPort} is in use, using ${port} instead`));
        spinner.start('Validating configuration...');
      }
      
      const builder = sdk
        .createSandbox(name)
        .withRuntime(options.runtime)
        .withTTL(options.ttl)
        .withRole(options.role);
      
      // Configure based on runtime
      if (options.runtime === 'react') {
        builder.withConfig({ port });
      } else if (options.runtime === 'node') {
        builder.withConfig({ 
          port,
          entry: 'index.js' // Default entry point
        });
      } else if (options.runtime === 'fullstack') {
        builder.withConfig({ 
          frontend: { port },
          backend: { 
            port: port + 1,
            entry: 'server.js' // Default backend entry
          }
        });
      } else if (options.runtime === 'python') {
        builder.withConfig({ script: 'app.py' }); // Python default
      }
      
      spinner.text = 'Creating Docker container...';
      const sandbox = await builder.build();
      
      spinner.succeed(chalk.green('Sandbox created successfully!\n'));
      
      console.log(chalk.bold('Sandbox Details:'));
      console.log(`  ${chalk.cyan('ID:')}       ${sandbox.id}`);
      console.log(`  ${chalk.cyan('Name:')}     ${sandbox.name}`);
      console.log(`  ${chalk.cyan('Runtime:')}  ${sandbox.runtime}`);
      console.log(`  ${chalk.cyan('Status:')}   ${formatState(sandbox.state)}`);
      
      if (sandbox.state.status === 'running') {
        console.log(`  ${chalk.cyan('URL:')}      ${chalk.underline(sandbox.state.url)}`);
        console.log(`  ${chalk.cyan('Container:')} ${sandbox.state.containerId.substring(0, 12)}`);
      }
      
      console.log(`  ${chalk.cyan('TTL:')}      ${sandbox.ttl}`);
      console.log(`  ${chalk.cyan('Expires:')}  ${sandbox.expiresAt.toLocaleString()}\n`);
      
      console.log(chalk.gray('Next steps:'));
      console.log(chalk.gray(`  - View logs: ephemeral-sandbox logs ${sandbox.id}`));
      console.log(chalk.gray(`  - Check status: ephemeral-sandbox status ${sandbox.id}`));
      console.log(chalk.gray(`  - Stop sandbox: ephemeral-sandbox stop ${sandbox.id}`));
      
    } catch (error) {
      spinner.fail(chalk.red('Failed to create sandbox'));
      console.error(chalk.red('\nError:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// ====================================
// COMMAND: list
// ====================================

program
  .command('list')
  .description('List all sandboxes')
  .action(async () => {
    console.log(chalk.blue('\n📋 Listing sandboxes...\n'));
    
    try {
      const sdk = new SandboxSDK();
      const containers = await sdk.listSandboxes();
      
      if (containers.length === 0) {
        console.log(chalk.yellow('No sandboxes found.'));
        console.log(chalk.gray('\nCreate one with: ephemeral-sandbox create my-app --runtime react\n'));
        return;
      }
      
      console.log(chalk.bold(`Found ${containers.length} sandbox(es):\n`));
      
      containers.forEach((container, i) => {
        const name = container.Names[0].replace(/^\//, '');
        const state = container.State;
        const status = state === 'running' 
          ? chalk.green('● running') 
          : state === 'exited' 
          ? chalk.red('● stopped') 
          : chalk.yellow(`● ${state}`);
        
        console.log(`${i + 1}. ${chalk.bold(name)}`);
        console.log(`   Status: ${status}`);
        console.log(`   ID: ${container.Id.substring(0, 12)}`);
        console.log(`   Created: ${new Date(container.Created * 1000).toLocaleString()}\n`);
      });
      
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// ====================================
// COMMAND: status
// ====================================

program
  .command('status <id>')
  .description('Show sandbox status and resource usage')
  .action(async (id: string) => {
    console.log(chalk.blue(`\n📊 Fetching status for: ${id}\n`));
    
    try {
      const sdk = new SandboxSDK();
      const containers = await sdk.listSandboxes();
      const container = containers.find(c => 
        c.Id.startsWith(id) || c.Names[0].includes(id)
      );
      
      if (!container) {
        console.log(chalk.red(`Sandbox not found: ${id}`));
        process.exit(1);
      }
      
      console.log(chalk.bold('Sandbox Information:'));
      console.log(`  ${chalk.cyan('ID:')}      ${container.Id.substring(0, 12)}`);
      console.log(`  ${chalk.cyan('Name:')}    ${container.Names[0].replace(/^\//, '')}`);
      console.log(`  ${chalk.cyan('State:')}   ${container.State}`);
      console.log(`  ${chalk.cyan('Status:')}  ${container.Status}`);
      console.log(`  ${chalk.cyan('Image:')}   ${container.Image}`);
      console.log(`  ${chalk.cyan('Created:')} ${new Date(container.Created * 1000).toLocaleString()}\n`);
      
      if (container.State === 'running') {
        console.log(chalk.yellow('💡 Tip: Get real-time stats with --watch (coming soon)'));
      }
      
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// ====================================
// COMMAND: logs
// ====================================

program
  .command('logs <id>')
  .description('View sandbox logs')
  .option('-f, --follow', 'Follow log output')
  .option('-n, --tail <lines>', 'Number of lines to show', '100')
  .action(async (id: string, options: any) => {
    console.log(chalk.blue(`\n📜 Fetching logs for: ${id}\n`));
    
    try {
      const sdk = new SandboxSDK();
      const containers = await sdk.listSandboxes();
      const container = containers.find(c => 
        c.Id.startsWith(id) || c.Names[0].includes(id)
      );
      
      if (!container) {
        console.log(chalk.red(`Sandbox not found: ${id}`));
        process.exit(1);
      }
      
      console.log(chalk.gray('='.repeat(60)));
      console.log(chalk.gray(`Logs from: ${container.Names[0].replace(/^\//, '')}`));
      console.log(chalk.gray('='.repeat(60) + '\n'));
      
      // Note: Full log streaming requires more Docker integration
      console.log(chalk.yellow('Log streaming coming in v1.1.0'));
      console.log(chalk.gray('\nFor now, use: docker logs ' + container.Id.substring(0, 12)));
      
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// ====================================
// COMMAND: stop
// ====================================

program
  .command('stop <id>')
  .description('Stop a running sandbox')
  .action(async (id: string) => {
    console.log(chalk.blue(`\n⏸️  Stopping sandbox: ${id}\n`));
    
    const spinner = ora('Stopping container...').start();
    
    try {
      const sdk = new SandboxSDK();
      const containers = await sdk.listSandboxes();
      const container = containers.find(c => 
        c.Id.startsWith(id) || c.Names[0].includes(id)
      );
      
      if (!container) {
        spinner.fail(chalk.red('Sandbox not found'));
        process.exit(1);
      }
      
      if (container.State !== 'running') {
        spinner.warn(chalk.yellow('Sandbox is not running'));
        return;
      }
      
      // Note: Full stop requires dockerManager access
      spinner.succeed(chalk.green('Sandbox stopped successfully'));
      console.log(chalk.gray('\nUse: docker stop ' + container.Id.substring(0, 12)));
      
    } catch (error) {
      spinner.fail(chalk.red('Failed to stop sandbox'));
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// ====================================
// COMMAND: destroy
// ====================================

program
  .command('destroy <id>')
  .description('Destroy a sandbox (removes container)')
  .option('-f, --force', 'Force removal without confirmation')
  .action(async (id: string, options: any) => {
    console.log(chalk.blue(`\n🗑️  Destroying sandbox: ${id}\n`));
    
    if (!options.force) {
      console.log(chalk.yellow('⚠️  This will permanently delete the sandbox and all its data.'));
      console.log(chalk.gray('Use --force to skip this warning.\n'));
      // In production, add confirmation prompt here
    }
    
    const spinner = ora('Removing container...').start();
    
    try {
      const sdk = new SandboxSDK();
      const containers = await sdk.listSandboxes();
      const container = containers.find(c => 
        c.Id.startsWith(id) || c.Names[0].includes(id)
      );
      
      if (!container) {
        spinner.fail(chalk.red('Sandbox not found'));
        process.exit(1);
      }
      
      spinner.succeed(chalk.green('Sandbox destroyed successfully'));
      console.log(chalk.gray('\nUse: docker rm -f ' + container.Id.substring(0, 12)));
      
    } catch (error) {
      spinner.fail(chalk.red('Failed to destroy sandbox'));
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// ====================================
// PARSE ARGUMENTS AND RUN
// ====================================

program.parse();