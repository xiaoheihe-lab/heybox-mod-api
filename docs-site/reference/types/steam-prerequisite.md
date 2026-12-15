# steam-prerequisite 类型参考

对应源文件：`types/steam-prerequisite.d.ts`。

## SteamPrerequisiteCheckReason

```ts
export type SteamPrerequisiteCheckReason =
  | 'game-open'
  | 'manual-recheck'
  | 'view-enter'
  | 'mod-change'
```

## SteamPrerequisitePresentation

```ts
export interface SteamPrerequisitePresentation {
  title: string
  content: string
  /** 可选说明配图，须使用 HTTPS 链接 */
  imageUrl?: string
  installButtonText: string
  openingText: string
  openFailedText: string
  recheckButtonText: string
  checkingText: string
  notFoundText: string
  checkFailedText: string
}
```

## SteamPrerequisiteCheckContext

```ts
export interface SteamPrerequisiteCheckContext {
  appid: number
  gameId: number
  gamePath: string
  reason: SteamPrerequisiteCheckReason
  /** 当前已注册 Mod 库存快照（含已禁用 Mod） */
  mods?: LoadOrderModSnapshot[]
}
```

## SteamPrerequisiteRegistration

```ts
export interface SteamPrerequisiteRegistration {
  id: string
  steamAppId: number
  presentation: SteamPrerequisitePresentation
  /** 可选适用性钩子：返回 false 时省略本项并跳过 check；声明后会随 Mod 变更自动刷新 */
  isRequired?(context: SteamPrerequisiteCheckContext): boolean | Promise<boolean>
  check(context: SteamPrerequisiteCheckContext): boolean | Promise<boolean>
}
```

## SteamPrerequisiteStatus / SteamPrerequisiteSnapshot

```ts
export type SteamPrerequisiteStatus = 'installed' | 'missing' | 'error'

export interface SteamPrerequisiteUiItem {
  id: string
  steamAppId: number
  storeUrl: string
  presentation: SteamPrerequisitePresentation
  status: SteamPrerequisiteStatus
}

export interface SteamPrerequisiteSnapshot {
  supported: boolean
  appid: number
  reason: SteamPrerequisiteCheckReason
  prerequisites: SteamPrerequisiteUiItem[]
}

export interface SteamPrerequisiteCheckStatus {
  appid: number
  initialized: boolean
  checked: boolean
  snapshot: SteamPrerequisiteSnapshot | null
}

export interface SteamPrerequisiteOpenStoreResult {
  appid: number
  prerequisiteId: string
  steamAppId: number
  opened: true
}
```
