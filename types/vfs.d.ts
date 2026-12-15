/**
 * 托管部署域：ManagedDeploymentMutation 事务式部署变更、文件覆盖共存策略与受管理生命周期钩子
 */
import type { LoadOrderModSnapshot } from './load-order'

/** 文件覆盖共存策略：`prefer_new` 新模组覆盖胜出并记录优先级；`prefer_existing` 保留旧模组文件并记录优先级共存 */
export type FileOverrideConflictStrategy = 'prefer_new' | 'prefer_existing'

/** 文件覆盖规则（持久化在 manifest 中）：无环全序 + 可选单文件指定胜出方 */
export type FileOverrideRules = {
  /** 从低优先级到高优先级排列的 modKey（越靠后越优先、胜出覆盖） */
  modPriority: string[]
  /** 单文件级别的胜出方覆盖：targetPath -> winning modKey（优先级高于 modPriority） */
  fileWinners: Record<string, string>
}

/** 一条已部署文件记录；targetPath 相对游戏根目录 */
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

/** 游戏目录内单个文件的快照行 */
export type ManagedDeploymentGameFile = {
  targetPath: string
  absolutePath: string
  hash?: string | null
  exists?: boolean
  managed?: boolean
}

/** mutation 开始时 VFS 托管部署的状态快照 */
export type ManagedDeploymentMutationSnapshot = {
  gamePath: string
  entries: ManagedDeploymentEntry[]
  gameFiles?: ManagedDeploymentGameFile[]
}

/** 可提交的托管部署变更操作 */
export type ManagedDeploymentMutationOperation =
  | {
      /** 把托管文件从 from 移动到 to（expectedHash 用于校验当前内容） */
      type: 'moveDeployment'
      modKey: string
      from: string
      to: string
      expectedHash?: string
    }
  | {
      /** 把游戏目录中已有的文件接纳为托管部署（from 移动到 to 并纳入管理） */
      type: 'adoptDeployment'
      modKey: string
      from: string
      to: string
      expectedHash?: string
    }
  | {
      /** 更新 mod 元数据 */
      type: 'setModMetadata'
      modKey: string
      patch: Record<string, unknown>
    }

/** 快照过滤与包含选项 */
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

/** mutation 应用结果 */
export type ManagedDeploymentMutationResult = {
  ok: boolean
  applied: number
  warnings: Array<{ message: string; details?: Record<string, unknown> }>
}

/** 快照 + 变更收集器：回调内调用操作方法收集变更，返回后由基座统一应用 */
export type ManagedDeploymentMutation = ManagedDeploymentMutationSnapshot & {
  moveDeployment(input: Omit<Extract<ManagedDeploymentMutationOperation, { type: 'moveDeployment' }>, 'type'>): void
  adoptDeployment(input: Omit<Extract<ManagedDeploymentMutationOperation, { type: 'adoptDeployment' }>, 'type'>): void
  setModMetadata(input: Omit<Extract<ManagedDeploymentMutationOperation, { type: 'setModMetadata' }>, 'type'>): void
  warn(message: string, details?: Record<string, unknown>): void
}

/**
 * 托管部署钩子触发阶段：
 * - `beforeEnable` / `beforeDisable` / `beforeUninstall`：在 VFS 写文件前执行，抛错会中止本次受管理操作；
 * - `afterEnable` / `afterDisable` / `afterUninstall`：在 VFS 完成后执行，保持 best-effort 语义（失败仅记警告，不回滚 VFS）。
 */
export type ManagedDeploymentHookPhase =
  | 'beforeEnable'
  | 'beforeDisable'
  | 'beforeUninstall'
  | 'afterEnable'
  | 'afterDisable'
  | 'afterUninstall'

/** 传给 `registerManagedDeploymentHook` 回调的负载 */
export interface ManagedDeploymentHookPayload {
  appid?: number
  gameId?: number
  gamePath: string
  modKey: string
  modType: string
  /** 目标 Mod 的库存快照（卸载后可从变更前快照读取） */
  mod?: LoadOrderModSnapshot
  [key: string]: unknown
}

/** 托管部署变更入口 */
export interface IExtensionVfsApi {
  /** 在快照上以事务方式修改托管部署：回调内调用 mutation 方法收集操作，返回后由基座统一应用并返回结果 */
  runManagedDeploymentMutation<T = unknown>(
    options: ManagedDeploymentMutationOptions,
    callback: (mutation: ManagedDeploymentMutation) => T | Promise<T>
  ): Promise<ManagedDeploymentMutationResult>
}
