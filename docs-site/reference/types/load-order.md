# load-order 类型参考

对应源文件：`types/load-order.d.ts`。

## LoadOrderReason

```ts
export type LoadOrderReason =
  | 'open'
  | 'refresh'
  | 'user-save'
  | 'manual-deploy'
  | 'after-enable'
  | 'after-disable'
  | 'after-uninstall'
  | 'after-reconfigure'
```

## LoadOrderDeploymentStatus

```ts
export type LoadOrderDeploymentStatus = 'clean' | 'dirty' | 'deploying' | 'failed'
```

## LoadOrderErrorCode

```ts
export type LoadOrderErrorCode =
  | 'LOAD_ORDER_NOT_SUPPORTED'
  | 'LOAD_ORDER_STALE'
  | 'LOAD_ORDER_INVALID'
  | 'LOAD_ORDER_BUSY'
  | 'LOAD_ORDER_DEPLOY_FAILED'
```

## LoadOrderModSnapshot

```ts
export interface LoadOrderModSnapshot {
  modKey: string
  modId?: number
  fileId?: number
  versionId?: number
  modType?: string
  enabled: boolean
  metaInfo: Record<string, unknown>
  /** 当前 manifest 文件栈顶属于该 Mod 的游戏根相对路径（统一 /）；不下发 Web */
  deployedPaths?: string[]
}
```

## LoadOrderEntryBadge

```ts
export type LoadOrderBadgeTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success'

export interface LoadOrderEntryBadge {
  label: string
  tone?: LoadOrderBadgeTone
  title?: string
}
```

## LoadOrderProviderAction

```ts
export interface LoadOrderProviderAction {
  id: string
  label: string
  actionName: string
  args?: unknown[]
}
```

## LoadOrderContext

```ts
export interface LoadOrderContext {
  appid: number
  gameId: number
  gamePath: string
  revision: number
  reason: LoadOrderReason
  savedOrder: string[]
  savedEnabled?: Record<string, boolean>
  deploymentStatus?: LoadOrderDeploymentStatus
  mods: LoadOrderModSnapshot[]
}
```

## LoadOrderEntry

```ts
export interface LoadOrderEntry {
  id: string
  ownerModKey: string
  name: string
  enabled: boolean
  external?: boolean
  locked?: boolean
  indexLabel?: string
  badges?: LoadOrderEntryBadge[]
  warning?: string
  canToggle?: boolean
  data?: Record<string, unknown>
}
```

## LoadOrderRegistration

```ts
export interface LoadOrderRegistration {
  id: string
  gameId: number | string
  title: string
  usageInstructions?: string | string[]
  /** 负责的 modType 列表；包含通配符 '*' 时可覆盖无 modType 的直装（Direct）Mod */
  modTypes: string[]
  allowExternalEntries?: boolean
  allowToggleEnabled?: boolean
  actions?: LoadOrderProviderAction[]
  isModRelevant?(mod: LoadOrderModSnapshot): boolean | Promise<boolean>
  deserializeLoadOrder(context: LoadOrderContext): LoadOrderEntry[] | Promise<LoadOrderEntry[]>
  validate?(
    previous: LoadOrderEntry[],
    current: LoadOrderEntry[],
    context: LoadOrderContext
  ): void | Promise<void>
  serializeLoadOrder(entries: LoadOrderEntry[], context: LoadOrderContext): void | Promise<void>
  onDidDeploy?(entries: LoadOrderEntry[], context: LoadOrderContext): void | Promise<void>
}
```

## LoadOrderPersistedState

```ts
export interface LoadOrderPersistedError {
  code: string
  message: string
}

export interface LoadOrderPersistedState {
  schemaVersion: 1
  revision: number
  orderedEntryIds: string[]
  enabledByEntryId?: Record<string, boolean>
  appliedRevision?: number
  deploymentStatus: LoadOrderDeploymentStatus
  lastError?: LoadOrderPersistedError
  updatedAt: string
}
```

## LoadOrderSnapshot

```ts
export interface LoadOrderProviderSummary {
  id: string
  title: string
  usageInstructions?: string[]
  allowToggleEnabled?: boolean
  actions?: LoadOrderProviderAction[]
}

export interface LoadOrderUiEntry {
  id: string
  ownerModKey: string
  name: string
  enabled: boolean
  external?: boolean
  locked?: boolean
  indexLabel?: string
  badges?: LoadOrderEntryBadge[]
  warning?: string
  canToggle?: boolean
}

export interface LoadOrderSnapshot {
  supported: boolean
  providers: LoadOrderProviderSummary[]
  providerId?: string
  revision: number
  entries: LoadOrderUiEntry[]
  deploymentStatus: LoadOrderDeploymentStatus
  appliedRevision?: number
  lastError?: LoadOrderPersistedError
}
```
