/**
 * 加载顺序（Load Order）类型（extension 通过 context.registerLoadOrder 注册 provider）
 */

/** 触发加载顺序交互的原因 */
export type LoadOrderReason =
  | 'open'
  | 'refresh'
  | 'user-save'
  | 'manual-deploy'
  | 'after-enable'
  | 'after-disable'
  | 'after-uninstall'
  | 'after-reconfigure'

/** 部署状态：clean 干净、dirty 待部署、deploying 部署中、failed 失败 */
export type LoadOrderDeploymentStatus = 'clean' | 'dirty' | 'deploying' | 'failed'

/** 加载顺序错误码 */
export type LoadOrderErrorCode =
  | 'LOAD_ORDER_NOT_SUPPORTED'
  | 'LOAD_ORDER_STALE'
  | 'LOAD_ORDER_INVALID'
  | 'LOAD_ORDER_BUSY'
  | 'LOAD_ORDER_DEPLOY_FAILED'

/** 参与加载顺序的单个 Mod 快照 */
export interface LoadOrderModSnapshot {
  modKey: string
  modId?: number
  fileId?: number
  versionId?: number
  modType?: string
  enabled: boolean
  metaInfo: Record<string, unknown>
  /** 当前 manifest 文件栈顶属于该 Mod 的游戏根相对路径（统一 `/`）；不下发 Web */
  deployedPaths?: string[]
}

/** 条目标签的视觉语义色调 */
export type LoadOrderBadgeTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success'

/** 条目元数据标签（例如 ESM、ESL、Native、缺失主文件提示等） */
export interface LoadOrderEntryBadge {
  label: string
  tone?: LoadOrderBadgeTone
  title?: string
}

/** 暴露在加载顺序弹窗工具栏中的扩展动作按钮（点击经 `callExtensionAction` 分派） */
export interface LoadOrderProviderAction {
  id: string
  label: string
  actionName: string
  args?: unknown[]
}

/** 加载顺序钩子的上下文 */
export interface LoadOrderContext {
  appid: number
  gameId: number
  gamePath: string
  /** 状态修订号，用于乐观锁（stale 检测） */
  revision: number
  reason: LoadOrderReason
  /** 上次持久化的顺序 */
  savedOrder: string[]
  /** 开启 `allowToggleEnabled` 时持久化保存的单条启停映射 */
  savedEnabled?: Record<string, boolean>
  /** 当前 provider 的持久化部署状态；失败/待部署时可用于恢复 `savedOrder`，避免磁盘旧文件覆盖待重试的用户选择 */
  deploymentStatus?: LoadOrderDeploymentStatus
  mods: LoadOrderModSnapshot[]
}

/** 一个加载顺序条目 */
export interface LoadOrderEntry {
  id: string
  ownerModKey: string
  name: string
  enabled: boolean
  /** 显式声明为外部条目（如手动安装或工具生成的文件）；此时 `ownerModKey` 须为空字符串且 provider 需声明 `allowExternalEntries: true` */
  external?: boolean
  /** 锁定条目位置；UI 与 SDK 保存校验均禁止移动或穿过锁定位置 */
  locked?: boolean
  /** 可选格式化槽位编号（例如十六进制槽位 `'00'` 或 `'FE 000'`） */
  indexLabel?: string
  /** 可选元数据标签（例如 ESM、ESL、Master） */
  badges?: LoadOrderEntryBadge[]
  /** 可选告警文本（例如缺失前置主文件、不兼容表单版本） */
  warning?: string
  /** 在 provider 开启 `allowToggleEnabled` 时，标识用户是否可切换该条目的启停状态 */
  canToggle?: boolean
  /** 扩展私有数据（须 JSON 可序列化，不会下发给 Web） */
  data?: Record<string, unknown>
}

/** provider 注册配置：extension 通过 `context.registerLoadOrder` 提交 */
export interface LoadOrderRegistration {
  /** provider 唯一标识 */
  id: string
  gameId: number | string
  title: string
  usageInstructions?: string | string[]
  /** 该 provider 负责的 modType 列表；包含通配符 `'*'` 时可覆盖无 `modType` 的直装（Direct）Mod（建议配合 `isModRelevant` 精确过滤） */
  modTypes: string[]
  /** 是否允许贡献无来源注册 Mod 的外部条目（`external: true, ownerModKey: ''`） */
  allowExternalEntries?: boolean
  /** 是否允许用户在加载顺序 UI 中独立启停单个条目（持久化到 `enabledByEntryId` 并经 `context.savedEnabled` 读回） */
  allowToggleEnabled?: boolean
  /** 可选工具栏动作按钮（点击后调用对应扩展动作并刷新快照） */
  actions?: LoadOrderProviderAction[]
  /** 判断某个 Mod 是否参与此加载顺序（生命周期比对同时评估变更前/后快照） */
  isModRelevant?(mod: LoadOrderModSnapshot): boolean | Promise<boolean>
  /** 从游戏文件与库存反序列化出当前顺序 */
  deserializeLoadOrder(context: LoadOrderContext): LoadOrderEntry[] | Promise<LoadOrderEntry[]>
  /** 校验用户调整后的顺序；校验失败应抛出错误（通用 ID 完整性、锁定位置与 revision 已由 SDK 校验） */
  validate?(
    previous: LoadOrderEntry[],
    current: LoadOrderEntry[],
    context: LoadOrderContext
  ): void | Promise<void>
  /** 把最终顺序写回游戏文件或调用官方部署工具；成功后 SDK 会在同一队列内自动重建已注册的 FileMerge 文件 */
  serializeLoadOrder(entries: LoadOrderEntry[], context: LoadOrderContext): void | Promise<void>
  /** 部署完成后的尽力而为回调（在 `clean` 持久化后执行，抛错仅记日志，不回滚状态） */
  onDidDeploy?(entries: LoadOrderEntry[], context: LoadOrderContext): void | Promise<void>
}

/** 持久化的加载顺序错误 */
export interface LoadOrderPersistedError {
  code: string
  message: string
}

/** 持久化的加载顺序状态 */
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

/** provider 摘要（用于 UI 列表与工具栏） */
export interface LoadOrderProviderSummary {
  id: string
  title: string
  usageInstructions?: string[]
  allowToggleEnabled?: boolean
  actions?: LoadOrderProviderAction[]
}

/** UI 展示用的条目（不包含扩展私有 `data`） */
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

/** 加载顺序部署后的快照（`api.loadOrder.deploy` 的返回） */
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
