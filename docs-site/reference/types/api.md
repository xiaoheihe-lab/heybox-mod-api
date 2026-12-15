# api 类型参考

对应源文件：`types/api.d.ts`。

## IExtensionPathApi

```ts
export interface IExtensionPathApi {
  sep: string
  join(...segments: unknown[]): string
  normalize(filePath: unknown): string
  basename(filePath: unknown, ext?: unknown): string
  dirname(filePath: unknown): string
  extname(filePath: unknown): string
}
```

## IExtensionFsStats

```ts
export type ExtensionFsEncoding =
  | 'ascii'
  | 'utf8'
  | 'utf-8'
  | 'utf16le'
  | 'utf-16le'
  | 'ucs2'
  | 'ucs-2'
  | 'base64'
  | 'base64url'
  | 'latin1'
  | 'binary'
  | 'hex'

export type ExtensionFsReadFileOptions = ExtensionFsEncoding | { encoding?: ExtensionFsEncoding | null } | null
export type ExtensionFsReadFileResult = string | Uint8Array

export interface IExtensionFsStats {
  isFile: boolean
  isDirectory: boolean
  isSymbolicLink: boolean
  size: number
  mtimeMs: number
  ctimeMs: number
  birthtimeMs: number
}
```

## IExtensionFsApi

```ts
export interface IExtensionFsApi {
  stat(filePath: unknown): Promise<IExtensionFsStats>
  readdir(filePath: unknown): Promise<string[]>
  readFile(filePath: unknown, options?: ExtensionFsReadFileOptions): Promise<ExtensionFsReadFileResult>
  statAsync(filePath: unknown): Promise<IExtensionFsStats>
  readdirAsync(filePath: unknown): Promise<string[]>
  readFileAsync(filePath: unknown, options?: ExtensionFsReadFileOptions): Promise<ExtensionFsReadFileResult>
}
```

## IExtensionArchiveEntry

```ts
export interface IExtensionArchiveEntry {
  path: string
  size?: number
  isDirectory: boolean
}
```

## IExtensionArchiveApi

```ts
export interface IExtensionArchiveApi {
  extractZip(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extractZipAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extractRar(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extractRarAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extract7z(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extract7zAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extract(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extractAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  list(archivePath: unknown): Promise<IExtensionArchiveEntry[]>
  listAsync(archivePath: unknown): Promise<IExtensionArchiveEntry[]>
}
```

## IExtensionFileParseApi

```ts
export interface IExtensionFileParseApi {
  parseXmlToObject(xml: unknown): Promise<Record<string, unknown>>
  buildXmlFromObject(value: Record<string, unknown>): Promise<string>
}
```

## IExtensionConsoleApi

```ts
export interface IExtensionConsoleApi {
  log(...args: unknown[]): void
  warn(...args: unknown[]): void
  error(...args: unknown[]): void
}
```

## ExtensionEventListener

```ts
export type ExtensionEventListener = (...args: any[]) => unknown
```

## IExtensionEventApi

```ts
export interface IExtensionEventApi {
  on(eventName: string, listener: ExtensionEventListener): void
  once(eventName: string, listener: ExtensionEventListener): void
  removeListener(eventName: string, listener: ExtensionEventListener): void
  emit(eventName: string, ...args: any[]): boolean
}
```

## IExtensionSteamLaunchOptionsEntry

```ts
export interface IExtensionSteamLaunchOptionsEntry {
  userId: string
  localConfigPath: string
  launchOptions: string
}
```

## IExtensionSteamLaunchOptionFailure

```ts
export interface IExtensionSteamLaunchOptionFailure {
  userId: string
  localConfigPath: string
  message: string
}
```

## IExtensionSteamEnsureLaunchOptionResult

```ts
export interface IExtensionSteamEnsureLaunchOptionResult {
  entries: IExtensionSteamLaunchOptionsEntry[]
  updatedUserIds: string[]
  failures: IExtensionSteamLaunchOptionFailure[]
}
```

## ArchiveRootUiRequestPayload / ArchiveRootUiResponsePayload

```ts
export interface ArchiveRootTargetOption {
  id: string
  label: string
  description?: string
  destPrefix: string
}

export interface ArchiveRootKnownMarkers {
  folders?: string[]
  extensions?: string[]
  rootFilenames?: string[]
}

export interface ArchiveRootUiRequestPayload extends IExtensionUiRequestPayload {
  type: 'archive_root_select'
  description?: string
  modName?: string
  files: string[]
  suggestedPrefix?: string
  targets?: ArchiveRootTargetOption[]
  defaultTargetId?: string
  knownMarkers?: ArchiveRootKnownMarkers
}

export interface ArchiveRootUiResponsePayload {
  prefix: string
  targetId: string
  selectedFiles: string[]
}
```

## IExtensionUiRequestPayload

```ts
export interface IExtensionUiRequestPayload {
  type?: string
  title?: string
  content?: string
  choices?: Array<{
    id: string
    text?: string
    description?: string
    value?: boolean
    disabled?: boolean
    level?: number
    selectMode?: 'single' | 'checkbox' | 'radio' | 'none'
    groupId?: string
    payload?: unknown
  }>
  choiceMode?: 'single' | 'multiple'
  selectedChoiceIds?: string[]
  defaultChoiceId?: string
  confirm?: { text?: string; type?: string; visible?: boolean }
  cancel?: { text?: string; type?: string; visible?: boolean }
  [key: string]: unknown
}
```

## IExtensionUiResponse

```ts
export interface IExtensionUiResponse {
  requestId: string
  action: string
  confirmed: boolean
  payload?: unknown
}
```

## IExtensionUiRequestOptions

```ts
export interface IExtensionUiRequestOptions {
  timeoutMs?: number
}
```

## IExtensionApi

```ts
export interface IExtensionApi {
  events: IExtensionEventApi
  emitAndAwait<T = any>(eventName: string, ...args: any[]): Promise<T[]>
  onAsync(eventName: string, listener: (...args: any[]) => PromiseLike<any> | any): void
  vfs: IExtensionVfsApi
  loadOrder: {
    deploy(providerId: string): Promise<LoadOrderSnapshot>
  }
  util: {
    GameStoreHelper: IGameStoreHelper
    steam: {
      findByAppId(appId: string | number): Promise<{ gamePath: string } | null>
      getLaunchOptions(appId: string | number): Promise<IExtensionSteamLaunchOptionsEntry[]>
      setLaunchOptions(appId: string | number, launchOptions: string): Promise<IExtensionSteamLaunchOptionsEntry[]>
      ensureLaunchOptionArgument(appId: string | number, argument: string): Promise<IExtensionSteamEnsureLaunchOptionResult>
      clearLaunchOptions(appId: string | number): Promise<IExtensionSteamLaunchOptionsEntry[]>
      launchClient(): Promise<IExtensionUiResponse>
    }
    ui: {
      request(payload: IExtensionUiRequestPayload, options?: IExtensionUiRequestOptions): Promise<IExtensionUiResponse>
      notify(payload: IExtensionUiRequestPayload): void
    }
    fomod: FomodExtensionApi
    path: IExtensionPathApi
    fs: IExtensionFsApi
    archive: IExtensionArchiveApi
    fileParseApi: IExtensionFileParseApi
    sanitizeFilename(name: unknown, fallback?: string): string
    console: IExtensionConsoleApi
    pathPattern: (game: { gamePath?: string }, template: string) => string
  }
}
```
