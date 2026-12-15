# vfs 类型参考

对应源文件：`types/vfs.d.ts`。

## FileOverrideConflictStrategy / FileOverrideRules

```ts
export type FileOverrideConflictStrategy = 'prefer_new' | 'prefer_existing'

export type FileOverrideRules = {
  /** 从低优先级到高优先级排列的 modKey（越靠后越优先、胜出覆盖） */
  modPriority: string[]
  /** 单文件级别的胜出方覆盖：targetPath -> winning modKey（优先级高于 modPriority） */
  fileWinners: Record<string, string>
}
```

## ManagedDeploymentEntry

```ts
export type ManagedDeploymentEntry = {
  modKey: string
  modId?: number
  fileId?: number
  versionId?: number
  modType?: string
  targetPath: string
  absolutePath: string
  expectedHash: string
  currentHash?: string | null
  exists?: boolean
  metaInfo?: any
}
```

## ManagedDeploymentGameFile

```ts
export type ManagedDeploymentGameFile = {
  targetPath: string
  absolutePath: string
  hash?: string | null
  exists?: boolean
  managed?: boolean
}
```

## ManagedDeploymentMutationSnapshot

```ts
export type ManagedDeploymentMutationSnapshot = {
  gamePath: string
  entries: ManagedDeploymentEntry[]
  gameFiles?: ManagedDeploymentGameFile[]
}
```

## ManagedDeploymentMutationOperation

```ts
export type ManagedDeploymentMutationOperation =
  | {
      type: 'moveDeployment'
      modKey: string
      from: string
      to: string
      expectedHash?: string
    }
  | {
      type: 'adoptDeployment'
      modKey: string
      from: string
      to: string
      expectedHash?: string
    }
  | {
      type: 'setModMetadata'
      modKey: string
      patch: Record<string, unknown>
    }
```

## ManagedDeploymentMutationOptions

```ts
export type ManagedDeploymentMutationOptions = {
  modType?: string
  /** @deprecated Use includeManagedCurrentHashes/includeGameFileHashes for finer control. */
  includeCurrentHashes?: boolean
  includeManagedCurrentHashes?: boolean
  includeGameFileHashes?: boolean
  includeGameFiles?: {
    directories?: string[]
    extensions?: string[]
  }
}
```

## ManagedDeploymentMutationResult

```ts
export type ManagedDeploymentMutationResult = {
  ok: boolean
  applied: number
  warnings: Array<{ message: string; details?: Record<string, unknown> }>
}
```

## ManagedDeploymentMutation

```ts
export type ManagedDeploymentMutation = ManagedDeploymentMutationSnapshot & {
  moveDeployment(input: Omit<Extract<ManagedDeploymentMutationOperation, { type: 'moveDeployment' }>, 'type'>): void
  adoptDeployment(input: Omit<Extract<ManagedDeploymentMutationOperation, { type: 'adoptDeployment' }>, 'type'>): void
  setModMetadata(input: Omit<Extract<ManagedDeploymentMutationOperation, { type: 'setModMetadata' }>, 'type'>): void
  warn(message: string, details?: Record<string, unknown>): void
}
```

## ManagedDeploymentHookPhase

```ts
export type ManagedDeploymentHookPhase =
  | 'beforeEnable'
  | 'beforeDisable'
  | 'beforeUninstall'
  | 'afterEnable'
  | 'afterDisable'
  | 'afterUninstall'
```

## ManagedDeploymentHookPayload

```ts
export interface ManagedDeploymentHookPayload {
  appid?: number
  gameId?: number
  gamePath: string
  modKey: string
  modType: string
  mod?: LoadOrderModSnapshot
  [key: string]: unknown
}
```

## IExtensionVfsApi

```ts
export interface IExtensionVfsApi {
  runManagedDeploymentMutation<T = unknown>(
    options: ManagedDeploymentMutationOptions,
    callback: (mutation: ManagedDeploymentMutation) => T | Promise<T>
  ): Promise<ManagedDeploymentMutationResult>
}
```
