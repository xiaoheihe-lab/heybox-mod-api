/**
 * 安装时序域：Mod 类型规则、部署选项、installer 与属性抽取
 */
import type { FomodDeploymentOptions } from './fomod'
import type { FileOverrideConflictStrategy } from './vfs'

/** Mod 类型安装规则（目标路径、过滤条件等由具体扩展约定） */
export type ModTypeRule = Record<string, unknown>

/** 单个部署文件的校验策略：默认 `hash` 严格校验，合并产物或可变文件可使用 `exists` */
export type DeploymentFileVerification = 'hash' | 'exists'

/** 单个部署文件的冲突策略：默认 `prompt` 触发冲突预检，由 FileMerge 接管的文件须显式声明 `overwrite` */
export type DeploymentFileConflictPolicy = 'prompt' | 'overwrite'

/** 复制压缩包内文件到目标路径的安装指令 */
export interface CopyInstallInstruction {
  type: 'copy'
  source: string
  destination: string
  sourcePath?: string
  verification?: DeploymentFileVerification
  conflictPolicy?: DeploymentFileConflictPolicy
}

/** 由扩展动态生成文件内容的安装指令 */
export interface GenerateFileInstallInstruction {
  type: 'generatefile'
  destination: string
  source?: string
  /** 要写入的文本或二进制内容（Node 运行时 `Buffer` 也兼容 `Uint8Array`） */
  data?: string | Uint8Array | null
  verification?: DeploymentFileVerification
  conflictPolicy?: DeploymentFileConflictPolicy
}

/** 向当前 Mod 持久化写入元数据的安装指令 */
export interface AttributeInstallInstruction {
  type: 'attribute'
  key: string
  value: unknown
}

/** Installer 可产出的全部安装指令联合类型 */
export type InstallInstruction =
  | CopyInstallInstruction
  | GenerateFileInstallInstruction
  | AttributeInstallInstruction

/** Installer 标准返回值结构 */
export interface InstallerResult {
  instructions: InstallInstruction[]
  [key: string]: unknown
}

/** SDK 在调用 installer 时注入的注册 Mod 身份（由基座持有，不可被 Web 覆盖） */
export interface DeploymentModIdentity {
  modKey: string
  name: string
  version: string
}

/** enable 阶段由基座注入给 extension 的动态部署选项 */
export interface DeploymentOptions {
  /** SDK 注入的当前 Mod 身份标识（绝非随机 staging 路径）；旧适配器可忽略 */
  mod?: DeploymentModIdentity
  /**
   * Default Extension 专用：压缩包内 source 路径 -> default_path（相对游戏根目录）
   * - value 缺省/空字符串表示安装到游戏根目录
   */
  defaultPathBySource?: Record<string, string>
  /** Web 侧「忽略冲突并继续」：跳过 enable 前栈冲突预检，直接覆盖落地 */
  ignoreConflict?: boolean
  /** 冲突共存策略：`prefer_new`（新模组覆盖胜出并记录优先级）| `prefer_existing`（保留旧模组文件并记录优先级共存） */
  conflictStrategy?: FileOverrideConflictStrategy
  /** SDK 内部传给 extension 的原始文件物理路径映射：archive relative path -> hash pool absolute path */
  sourcePathByFile?: Record<string, string>
  /** FOMOD 专用部署上下文；storedState 由 SDK 注入 */
  fomod?: FomodDeploymentOptions
  /** SDK 注入的已持久化交互式目录根选择（来自 `metaInfo.archiveRoot`），用于重复启用时静默复用 */
  storedArchiveRoot?: unknown
  /** 预留给未来其他动态参数 */
  [key: string]: unknown
}

/** Installer 测试函数：判断是否能处理当前文件集合 */
export type InstallerTest = (
  files: string[],
  gameId: number | string
) => boolean | Promise<boolean> | { supported: boolean } | Promise<{ supported: boolean }>

/** Installer 执行函数：生成安装结果（通常包含 instructions） */
export type InstallerInstall = (
  files: string[],
  destinationPath?: string,
  options?: DeploymentOptions
) => InstallerResult | any | Promise<InstallerResult | any>

/** Vortex 风格属性抽取器：从 modInfo/modPath 抽取属性，结果合并进 mod 属性 */
export type AttributeExtractor = (
  modInfo: unknown,
  modPath: string
) => Record<string, unknown> | Promise<Record<string, unknown>>

/** 安装后只读文件指令视图：copy 复制文件，generatefile 生成文件 */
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

/** post-install 属性抽取上下文：安装指令生成并完成 ModType 路由后、VFS 落地前注入 */
export interface PostInstallerAttributeContext {
  /** 基座已知的游戏根目录；经 ModType 路由后的 destination 可能是绝对路径 */
  gamePath?: string
  /** 基座注入的当前 Mod 身份标识 */
  mod?: DeploymentModIdentity
  appid: number
  gameId: number
  modKey: string
  installerTypeId: string
  modTypeId: string
  /** 暂存目录（解压后的原始文件所在位置） */
  stagingPath: string
  archiveFiles: readonly string[]
  instructions: readonly FinalFileInstruction[]
}

/** post-install 属性抽取器：在安装指令生成后基于最终文件集合提取持久化属性（须确定且无副作用） */
export type PostInstallerAttributeExtractor = (
  context: PostInstallerAttributeContext
) => Record<string, unknown> | Promise<Record<string, unknown>>
