# mod-tool 类型参考

对应源文件：`types/mod-tool.d.ts`。

## ModToolContext

```ts
export interface ModToolContext {
  gamePath: string
  mods: LoadOrderModSnapshot[]
  /** 用户在工具箱中手动指定并持久化在 manifest 的自定义可执行文件路径 */
  customExecutablePath?: string
}
```

## ModToolDownloadSource

```ts
export type ModToolDownloadSource =
  | {
      kind: 'heybox'
      modId: number | string
      fileId?: number | string
    }
  | {
      kind: 'github'
      repo: string
      assetPattern?: string
      minVersion?: string
    }
```

## ModToolInstallModSpec / ModToolInstallMode / ModToolTier

```ts
export interface ModToolInstallModSpec {
  /** 站内/外部模组来源标识（如 'heybox'；预留多源扩展） */
  source: 'heybox' | (string & {})
  modId: number | string
  fileId?: number | string
}

export type ModToolInstallMode = 'package' | 'mod'

export type ModToolTier = 'core' | 'optional'
```

## ModToolPackageSpec

```ts
export interface ModToolPackageSpec {
  source: ModToolDownloadSource
  /** 相对于游戏根目录的安全子目录路径 */
  installDir: string
  /** 相对于 installDir 的存在性探针文件列表，全部存在即视为已安装 */
  probeFiles: string[]
  /** 可选根锚点文件，用于剥离外层包装目录；省略时回退为 probeFiles[0] */
  rootAnchor?: string
  /** 更新/重装时从旧目录保留的用户文件（相对于 installDir） */
  preserveFiles?: string[]
  /** 解压后需要忽略/删除的归档自带文件（相对于工具根） */
  excludeFiles?: string[]
}
```

## ModToolExecutable

```ts
export interface ModToolExecutable {
  path: string
  args?: string[]
  cwd?: string
}
```

## ModToolSnapshot

```ts
export interface ModToolSnapshot {
  id: string
  title: string
  running: boolean
  installed: boolean
  required: boolean
  hasPackage: boolean
  installMode?: ModToolInstallMode
  sourceKind?: string
  sourceModId?: number
  sourceFileId?: number
  downloadUrl?: string
  tier?: ModToolTier
  customExecutablePath?: string
  customExecutableMissing?: boolean
  resolvedExecutablePath?: string
  error?: string
  status: Record<string, unknown>
}
```

## ModToolRunResult / ModToolUninstallResult / ModToolErrorCode

```ts
export interface ModToolRunResult {
  started: true
  pid?: number
}

export interface ModToolUninstallResult {
  id: string
  uninstalled: true
}

export type ModToolErrorCode = 'MOD_TOOL_BUSY' | 'EXTENSION_REQUIRED_MODS_MISSING'
```

## ModToolRegistration

```ts
export interface ModToolRegistration {
  id: string
  title: string
  package?: ModToolPackageSpec
  installMod?: ModToolInstallModSpec
  downloadUrl?: string
  tier?: ModToolTier
  executable(context: ModToolContext): Promise<ModToolExecutable> | ModToolExecutable
  status?(context: ModToolContext): Promise<Record<string, unknown>> | Record<string, unknown>
  afterInstall?(context: ModToolContext): Promise<void> | void
  beforeRun?(context: ModToolContext): Promise<void> | void
  afterRun?(context: ModToolContext & { exitCode: number | null }): Promise<void> | void
}
```
