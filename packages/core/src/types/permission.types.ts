// ====================================
// BEGINNER EXPLANATION:
// keyof gets all the keys of a type as a union
// ====================================

// Example type
type User = {
  name: string;
  age: number;
  email: string;
};

// keyof User = 'name' | 'age' | 'email'
type UserKeys = keyof User;

// You can use it to ensure only valid keys are used:
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const user: User = { name: 'Alice', age: 30, email: 'alice@example.com' };
const userName = getProperty(user, 'name');    // ✅ Works! Returns string
const userAge = getProperty(user, 'age');      // ✅ Works! Returns number
// const userJob = getProperty(user, 'job');   // ❌ Error! 'job' not in User

// ====================================
// KEY INSIGHT:
// keyof turns an object type into a union of its keys!
// ====================================

// ====================================
// MAPPED TYPES: Transform one type into another
// ====================================

// Example 1: Make all properties optional
type MakeOptional<T> = {
  [K in keyof T]?: T[K];
};

type RequiredUser = {
  name: string;
  age: number;
};

type OptionalUser = MakeOptional<RequiredUser>;
// Result: { name?: string; age?: number; }

// ====================================
// HOW TO READ THIS:
// [K in keyof T]  → For each key K in type T
// ?:              → Make it optional
// T[K]            → Keep the same value type
// ====================================

// Example 2: Make all properties readonly
type MakeReadonly<T> = {
  readonly [K in keyof T]: T[K];
};

type MutableUser = {
  name: string;
  age: number;
};

type ImmutableUser = MakeReadonly<MutableUser>;
// Result: { readonly name: string; readonly age: number; }

// ====================================
// PATTERN:
// type NewType<T> = {
//   [K in keyof T]: SomeTransformation
// };
// ====================================

// ====================================
// KEY REMAPPING: Change property names!
// This is TypeScript 4.1+ magic 🪄
// ====================================

// Example: Add prefix to all keys
type AddPrefix<T, Prefix extends string> = {
  [K in keyof T as `${Prefix}${string & K}`]: T[K];
};

type Actions = {
  start: () => void;
  stop: () => void;
};

type PrefixedActions = AddPrefix<Actions, 'on'>;
// Result: { onstart: () => void; onstop: () => void; }

// ====================================
// HOW TO READ THIS:
// [K in keyof T as `${Prefix}${string & K}`]
//                 ^-- Key remapping happens here!
// 
// `${Prefix}${string & K}` → Template literal type
// string & K → Ensure K is treated as string
// ====================================

// Example: Capitalize keys
type CapitalizeKeys<T> = {
  [K in keyof T as Capitalize<string & K>]: T[K];
};

type LowercaseProps = {
  firstname: string;
  lastname: string;
};

type CapitalizedProps = CapitalizeKeys<LowercaseProps>;
// Result: { Firstname: string; Lastname: string; }




// ====================================
// OUR ACTUAL PERMISSION SYSTEM
// This is what we'll use in the SDK!
// ====================================

// Step 1: Define resource actions
export type ResourceAction = {
  read: boolean;
  write: boolean;
  delete: boolean;
};

export type SandboxActions = {
  start: boolean;
  stop: boolean;
  restart: boolean;
  delete: boolean;
  export: boolean;
  logs: boolean;
};

// Step 2: Create the mapped type
export type Permissions<T> = {
  [K in keyof T as `can${Capitalize<string & K>}`]: boolean;
};

// ====================================
// BREAKDOWN:
// 
// [K in keyof T as ...]  → For each key K in T, rename it to...
// `can${...}`            → Add 'can' prefix
// Capitalize<string & K> → Capitalize the key name
// : boolean              → All values are boolean
// ====================================

// Step 3: Use it!
export type SandboxPermissions = Permissions<SandboxActions>;
// Result: {
//   canStart: boolean;
//   canStop: boolean;
//   canRestart: boolean;
//   canDelete: boolean;
//   canExport: boolean;
//   canLogs: boolean;
// }

// Step 4: Helper to create default permissions
export function createPermissions<T extends Record<string, boolean>>(
  actions: T,
  defaultValue: boolean = false
): Permissions<T> {
  const permissions = {} as any;
  
  for (const key in actions) {
    const permissionKey = `can${key.charAt(0).toUpperCase()}${key.slice(1)}`;
    permissions[permissionKey] = defaultValue;
  }
  
  return permissions;
}

// ====================================
// BONUS: Role-based permissions
// ====================================

export type Role = 'admin' | 'user' | 'guest';

export type RolePermissions<T> = {
  [R in Role]: Permissions<T>;
};

// Example usage:
export type SandboxRolePermissions = RolePermissions<SandboxActions>;
// Result: {
//   admin: { canStart: boolean; canStop: boolean; ... }
//   user: { canStart: boolean; canStop: boolean; ... }
//   guest: { canStart: boolean; canStop: boolean; ... }
// }

export type ContainerActions = {
  inspect: boolean;
  attach: boolean;
  exec: boolean;
  kill: boolean;
};

export type ContainerPermissions = Permissions<ContainerActions>;

export function canPerform(
  permissions: SandboxPermissions,
  action: keyof SandboxActions
): boolean {
  // Convert action name to permission key
  // 'delete' -> 'canDelete'
  const permKey = `can${action.charAt(0).toUpperCase()}${action.slice(1)}` as keyof SandboxPermissions;
  
  return permissions[permKey] ?? false;
}
