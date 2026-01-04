// ====================================
// RUNTIME VALIDATION WITH ZOD
// Zod validates data at runtime AND generates TypeScript types!
// ====================================

import { z } from 'zod';
import type { RuntimeType } from '../types/runtime.types.js';

// ====================================
// BASIC SCHEMAS
// ====================================

// Schema for RuntimeType
export const RuntimeTypeSchema = z.enum(['react', 'node', 'fullstack', 'python']);

// ====================================
// HOW ZOD WORKS:
// z.enum(['a', 'b']) creates a schema that only accepts 'a' or 'b'
// At runtime, it throws an error if value is 'c'
// ====================================

// Schema for TTL (Time To Live)
export const TTLSchema = z.string().regex(
  /^\d+h$/,
  'TTL must be in format: "24h" (number followed by h)'
);

// Test it:
// TTLSchema.parse('24h');    // ✅ Valid
// TTLSchema.parse('5 hours'); // ❌ Throws error!

// Schema for sandbox name
export const SandboxNameSchema = z.string()
  .min(3, 'Name must be at least 3 characters')
  .max(50, 'Name must be less than 50 characters')
  .regex(
    /^[a-z0-9-]+$/,
    'Name must only contain lowercase letters, numbers, and hyphens'
  );

// ====================================
// RUNTIME CONFIG SCHEMAS
// These match our TypeScript types but validate at runtime!
// ====================================

export const ReactConfigSchema = z.object({
  port: z.number().int().min(1000).max(65535),
  viteConfig: z.object({}).optional()
});

export const NodeConfigSchema = z.object({
  port: z.number().int().min(1000).max(65535),
  entry: z.string().min(1)
});

export const FullStackConfigSchema = z.object({
  frontend: ReactConfigSchema,
  backend: NodeConfigSchema
});

export const PythonConfigSchema = z.object({
  script: z.string().min(1)
});

// ====================================
// DISCRIMINATED UNION IN ZOD
// This is POWERFUL - validation changes based on runtime!
// ====================================

export const SandboxConfigSchema = z.discriminatedUnion('runtime', [
  z.object({
    runtime: z.literal('react'),
    config: ReactConfigSchema
  }),
  z.object({
    runtime: z.literal('node'),
    config: NodeConfigSchema
  }),
  z.object({
    runtime: z.literal('fullstack'),
    config: FullStackConfigSchema
  }),
    z.object({
    runtime: z.literal('python'),
    config: PythonConfigSchema
  })
]);

// ====================================
// MAIN SANDBOX CREATION SCHEMA
// ====================================

export const CreateSandboxSchema = z.object({
  name: SandboxNameSchema,
  runtime: RuntimeTypeSchema,
  ttl: TTLSchema.default('24h'),
  config: z.union([
    ReactConfigSchema,
    NodeConfigSchema,
    FullStackConfigSchema,
    PythonConfigSchema
  ]).optional()
});

// ====================================
// TYPE INFERENCE: Generate TypeScript types from Zod schemas!
// This is the MAGIC - one source of truth for both!
// ====================================

export type CreateSandboxInput = z.infer<typeof CreateSandboxSchema>;
export type ValidatedReactConfig = z.infer<typeof ReactConfigSchema>;
export type ValidatedNodeConfig = z.infer<typeof NodeConfigSchema>;
export type ValidatedFullStackConfig = z.infer<typeof FullStackConfigSchema>;
export type ValidatedPythonConfig = z.infer<typeof PythonConfigSchema>;

// ====================================
// Now you have:
// 1. Runtime validation (Zod schemas)
// 2. TypeScript types (inferred from schemas)
// 3. Single source of truth!
// ====================================

export const EmailSchema = z.email();
export type Email = z.infer<typeof EmailSchema>;

export const EnvironmentSchema = z.enum(['development', 'staging', 'production']);
export type Environment = z.infer<typeof EnvironmentSchema>;