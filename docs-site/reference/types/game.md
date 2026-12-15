# game 类型参考

对应源文件：`types/game.d.ts`。

## SteamGameInfo

```ts
export interface SteamGameInfo {
  appid: number
  folder_path: string
}
```

## IGameStoreHelper

```ts
export interface IGameStoreHelper {
  findByAppId(appId: number | string | Array<number | string>): Promise<{ gamePath: string } | null>
  getGameInfoByAppid(appid: number): SteamGameInfo | undefined | Promise<SteamGameInfo | undefined>
  initialize(): Promise<void>
  refreshStore(): Promise<void>
}
```

## LocalModFeature

```ts
export type LocalModMarkType = 'prerequisite' | 'warning' | 'danger' | 'success'

export interface LocalModMark {
  type: LocalModMarkType
  label: string
}

export interface LocalModFeature {
  modId: number
  pinned?: boolean
  marked?: boolean
  mark?: LocalModMark
}
```

## ExternalInstallRootKind

```ts
export type ExternalInstallRootKind =
  | 'documents'
  | 'myGames'
  | 'savedGames'
  | 'localAppData'
  | 'appData'
```

## ExternalInstallRootDeclaration

```ts
export interface ExternalInstallRootDeclaration {
  id?: string
  label?: string
  root: ExternalInstallRootKind
  /** 相对该用户根目录的安全子目录路径（例如 'Fallout4'） */
  subPath: string
}
```

## AllowedInstallRoot

```ts
export interface AllowedInstallRoot {
  id: string
  kind: 'game' | ExternalInstallRootKind
  label: string
  tokenPrefix: string
  absolutePath: string
  external: boolean
  allowRootItself: boolean
  declared?: boolean
}
```

## GameConfig

```ts
export interface GameConfig {
  id?: number | string | 'default'
  queryPath: () => string | undefined | Promise<string | undefined>
  steamPrerequisites?: SteamPrerequisiteRegistration[]
  localModFeatures?: LocalModFeature[]
  externalRoots?: ExternalInstallRootDeclaration[]
  [key: string]: unknown
}
```
