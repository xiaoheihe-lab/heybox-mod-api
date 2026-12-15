/**
 * 外部 Mod 工具域（Mod Tools）：声明可由用户一键运行或直接安装的游戏外部工具（如脚本扩展器、排序/生成/构建工具）
 */
import type { LoadOrderModSnapshot } from './load-order'

/** 外部工具回调上下文 */
export interface ModToolContext {
  gamePath: string
  mods: LoadOrderModSnapshot[]
  /** 用户在工具箱中手动指定并持久化在 manifest 的自定义可执行文件路径 */
  customExecutablePath?: string
}

/**
 * 外部工具下载来源（可扩展多源协议；当前实现 `heybox`，`github` 为预留声明结构）。
 */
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

/**
 * 通过站内常规 Mod 链路安装此工具：
 * 归档正常进入 VFS / HashPool / 本地模组列表，用户在下方可正常管理该模组；
 * 工具箱上方依然走独立可执行文件探针（及 manifest 自定义路径）判断就绪状态与启动。
 */
export interface ModToolInstallModSpec {
  /** 站内/外部模组来源标识（如 `'heybox'`；预留多源扩展） */
  source: 'heybox' | (string & {})
  modId: number | string
  fileId?: number | string
}

/** 外部工具安装模式：`package` 独立解压到子目录不进本地模组列表；`mod` 走常规 Mod 安装并在下方正常显示 */
export type ModToolInstallMode = 'package' | 'mod'

/** 工具展示层级：`core`（默认）直显；`optional` 未安装且无告警时折叠收纳 */
export type ModToolTier = 'core' | 'optional'

/**
 * 外部工具直接安装包声明：直接解压到游戏目录子目录并通过轻量存在性文件探针校验，
 * 不进入 HashPool、registeredMods 或 VFS stateStacks。
 */
export interface ModToolPackageSpec {
  source: ModToolDownloadSource
  /** 相对于游戏根目录的安全子目录路径 */
  installDir: string
  /** 相对于 `installDir` 的存在性探针文件列表，全部存在即视为已安装 */
  probeFiles: string[]
  /** 可选根锚点文件，用于剥离压缩包外层包装目录；省略时回退为 `probeFiles[0]` */
  rootAnchor?: string
  /** 更新/重装时从旧目录保留的用户文件（相对于 `installDir`） */
  preserveFiles?: string[]
  /** 解压后需要忽略/删除的归档自带文件（相对于工具根） */
  excludeFiles?: string[]
}

/** 工具可执行文件描述（由 SDK 以 `shell: false` 启动） */
export interface ModToolExecutable {
  path: string
  args?: string[]
  cwd?: string
}

/** 工具状态快照（由内置动作 `getExtensionTools` / `setExtensionToolPath` 返回给共享 UI） */
export interface ModToolSnapshot {
  id: string
  title: string
  running: boolean
  installed: boolean
  required: boolean
  hasPackage: boolean
  /** 站内安装模式：`package` 独立解压到子目录不进本地模组列表；`mod` 走常规 Mod 安装并在下方正常显示 */
  installMode?: ModToolInstallMode
  sourceKind?: string
  sourceModId?: number
  sourceFileId?: number
  /** 官方或外站下载引导链接（`https://`、`http://` 或 `steam://`） */
  downloadUrl?: string
  /** 工具展示层级：`core`（默认）直显；`optional` 未安装且无告警时折叠收纳 */
  tier?: ModToolTier
  /** 保存在 manifest 中的自定义可执行文件路径 */
  customExecutablePath?: string
  /** 自定义路径对应的文件当前不存在（被移动或删除） */
  customExecutableMissing?: boolean
  /** 当前实际解析出的有效可执行文件路径（优先取存在的自定义路径，否则取 `status().executablePath`） */
  resolvedExecutablePath?: string
  error?: string
  /** 适配器 `status()` 返回的扩展状态，UI 约定字段包括 `installed` / `executablePath` / `attention` / `message` / `outputs` */
  status: Record<string, unknown>
}

/** `runExtensionTool` 动作返回值 */
export interface ModToolRunResult {
  started: true
  pid?: number
}

/** `uninstallExtensionTool` 动作返回值 */
export interface ModToolUninstallResult {
  id: string
  uninstalled: true
}

/** 外部工具相关错误码 */
export type ModToolErrorCode = 'MOD_TOOL_BUSY' | 'EXTENSION_REQUIRED_MODS_MISSING'

/**
 * 外部 Mod 工具注册配置（通过 `context.registerModTool` 注册）。
 *
 * SDK 负责进程生命周期管理、单游戏互斥锁（运行及 `afterRun` 期间禁止修改 Mod/排序）、
 * 持有适配器 Worker 防热重载中断，以及可选的直接安装包解压与升级保留。
 */
export interface ModToolRegistration {
  /** 工具唯一标识（同游戏内不可重复） */
  id: string
  /** 在共享本地工具栏中展示的名称 */
  title: string
  /** 可选直接安装包声明；声明后可一键安装、更新与卸载（与 `installMod` 互斥） */
  package?: ModToolPackageSpec
  /** 可选站内常规 Mod 安装声明（归档进入 VFS 与本地模组列表；与 `package` 互斥） */
  installMod?: ModToolInstallModSpec
  /** 官方或外站下载引导链接（须为 `https://`、`http://` 或 `steam://`） */
  downloadUrl?: string
  /** 工具展示层级；缺省视为 `'core'`，`'optional'` 未安装且无告警时折叠收纳 */
  tier?: ModToolTier
  /** 返回待启动的可执行文件路径、参数与工作目录（用户配置了自定义路径时会经 `context.customExecutablePath` 传入） */
  executable(context: ModToolContext): Promise<ModToolExecutable> | ModToolExecutable
  /** 可选状态查询；返回的 `installed` 优先于 `package` 探针，亦可附带 `executablePath`/`attention`/`message`/`outputs` */
  status?(context: ModToolContext): Promise<Record<string, unknown>> | Record<string, unknown>
  /** 可选安装完成回调（在 `package` 落盘后、安装探针校验前执行） */
  afterInstall?(context: ModToolContext): Promise<void> | void
  /** 可选运行前准备回调（等待在途 Mod 修改完成后执行；可用于校验前置、部署顺序、写工具配置） */
  beforeRun?(context: ModToolContext): Promise<void> | void
  /** 可选退出后处理回调（子进程关闭后执行，期间互斥锁与 Worker 租约仍保持） */
  afterRun?(context: ModToolContext & { exitCode: number | null }): Promise<void> | void
}
