# installer 类型参考

对应源文件：`types/installer.d.ts`。

## ModTypeRule

```ts
export type ModTypeRule = Record<string, unknown>
```

## InstallInstruction

```ts
export type DeploymentFileVerification = 'hash' | 'exists'
export type DeploymentFileConflictPolicy = 'prompt' | 'overwrite'

export interface CopyInstallInstruction {
  type: 'copy'
  source: string
  destination: string
  sourcePath?: string
  verification?: DeploymentFileVerification
  conflictPolicy?: DeploymentFileConflictPolicy
}

export interface GenerateFileInstallInstruction {
  type: 'generatefile'
  destination: string
  source?: string
  data?: string | Uint8Array | null
  verification?: DeploymentFileVerification
  conflictPolicy?: DeploymentFileConflictPolicy
}

export interface AttributeInstallInstruction {
  type: 'attribute'
  key: string
  value: unknown
}

export type InstallInstruction =
  | CopyInstallInstruction
  | GenerateFileInstallInstruction
  | AttributeInstallInstruction

export interface InstallerResult {
  instructions: InstallInstruction[]
  [key: string]: unknown
}
```

## DeploymentModIdentity

```ts
export interface DeploymentModIdentity {
  modKey: string
  name: string
  version: string
}
```

## DeploymentOptions

```ts
export interface DeploymentOptions {
  /** SDK 注入的当前 Mod 身份标识（绝非随机 staging 路径） */
  mod?: DeploymentModIdentity
  defaultPathBySource?: Record<string, string>
  ignoreConflict?: boolean
  /** 冲突共存策略：prefer_new（新模组覆盖胜出）| prefer_existing（保留旧模组并记录优先级共存） */
  conflictStrategy?: FileOverrideConflictStrategy
  sourcePathByFile?: Record<string, string>
  fomod?: FomodDeploymentOptions
  /** SDK 注入的已持久化交互式目录根选择（来自 metaInfo.archiveRoot），用于重复启用时静默复用 */
  storedArchiveRoot?: unknown
  [key: string]: unknown
}
```

## InstallerTest

```ts
export type InstallerTest = (
  files: string[],
  gameId: number | string
) => boolean | Promise<boolean> | { supported: boolean } | Promise<{ supported: boolean }>
```

## InstallerInstall

```ts
export type InstallerInstall = (
  files: string[],
  destinationPath?: string,
  options?: DeploymentOptions
) => InstallerResult | any | Promise<InstallerResult | any>
```

## AttributeExtractor

```ts
export type AttributeExtractor = (
  modInfo: unknown,
  modPath: string
) => Record<string, unknown> | Promise<Record<string, unknown>>
```

## FinalFileInstruction

```ts
export type FinalFileInstruction =
  | {
      readonly type: 'copy'
      readonly source: string
      readonly destination: string
      readonly verification?: DeploymentFileVerification
      readonly conflictPolicy?: DeploymentFileConflictPolicy
    }
  | {
      readonly type: 'generatefile'
      readonly source?: string
      readonly destination: string
      readonly data?: string | Uint8Array | null
      readonly verification?: DeploymentFileVerification
      readonly conflictPolicy?: DeploymentFileConflictPolicy
    }
```

## PostInstallerAttributeContext

```ts
export interface PostInstallerAttributeContext {
  gamePath?: string
  mod?: DeploymentModIdentity
  appid: number
  gameId: number
  modKey: string
  installerTypeId: string
  modTypeId: string
  stagingPath: string
  archiveFiles: readonly string[]
  instructions: readonly FinalFileInstruction[]
}
```

## PostInstallerAttributeExtractor

```ts
export type PostInstallerAttributeExtractor = (
  context: PostInstallerAttributeContext
) => Record<string, unknown> | Promise<Record<string, unknown>>
```
