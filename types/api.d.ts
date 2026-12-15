/**
 * 门面 API 域：IExtensionApi 及其工具子面（path / fs / archive / fileParseApi / console / events / steam / ui）
 */
import type { FomodExtensionApi } from './fomod'
import type { IGameStoreHelper } from './game'
import type { LoadOrderSnapshot } from './load-order'
import type { IExtensionVfsApi } from './vfs'

/** Extension API - 路径处理工具（Worker 本地同步实现） */
export interface IExtensionPathApi {
  sep: string
  join(...segments: unknown[]): string
  normalize(filePath: unknown): string
  basename(filePath: unknown, ext?: unknown): string
  dirname(filePath: unknown): string
  extname(filePath: unknown): string
}

/** 与 Node `BufferEncoding` 兼容的文本编码联合类型（自包含，不依赖 `@types/node`） */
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
/** 读取结果：指定编码时返回 `string`，否则返回二进制字节（Node 运行时为 `Buffer`，兼容 `Uint8Array`） */
export type ExtensionFsReadFileResult = string | Uint8Array

/** fs.stat 的序列化结果 */
export interface IExtensionFsStats {
  isFile: boolean
  isDirectory: boolean
  isSymbolicLink: boolean
  size: number
  mtimeMs: number
  ctimeMs: number
  birthtimeMs: number
}

/** 主线程代理文件系统只读接口（仅 stat/readdir/readFile；路径含 \0 会抛错） */
export interface IExtensionFsApi {
  stat(filePath: unknown): Promise<IExtensionFsStats>
  readdir(filePath: unknown): Promise<string[]>
  readFile(filePath: unknown, options?: ExtensionFsReadFileOptions): Promise<ExtensionFsReadFileResult>
  statAsync(filePath: unknown): Promise<IExtensionFsStats>
  readdirAsync(filePath: unknown): Promise<string[]>
  readFileAsync(filePath: unknown, options?: ExtensionFsReadFileOptions): Promise<ExtensionFsReadFileResult>
}

/** 压缩包条目 */
export interface IExtensionArchiveEntry {
  path: string
  size?: number
  isDirectory: boolean
}

/** 压缩包解压 / 列目录接口。`*Async` 为同实现的历史别名 */
export interface IExtensionArchiveApi {
  /** 解压 zip */
  extractZip(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extractZipAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  /** 解压 rar */
  extractRar(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extractRarAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  /** 解压 7z（solid 压缩，全量解压） */
  extract7z(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extract7zAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  /** 按扩展名自动分派到 zip/rar/7z 解压 */
  extract(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  extractAsync(archivePath: unknown, destinationPath: unknown): Promise<string[]>
  /** 不解压列出文件树（zip/7z 为纯 peek；rar 会退化为解压到临时目录遍历） */
  list(archivePath: unknown): Promise<IExtensionArchiveEntry[]>
  listAsync(archivePath: unknown): Promise<IExtensionArchiveEntry[]>
}

/** 文件解析与序列化工具（基于 xml2js） */
export interface IExtensionFileParseApi {
  /** 将 XML 文本解析为普通对象 */
  parseXmlToObject(xml: unknown): Promise<Record<string, unknown>>
  /** 将普通对象序列化为 UTF-8 XML 文本（含 XML 声明头） */
  buildXmlFromObject(value: Record<string, unknown>): Promise<string>
}

/**
 * 扩展开发者控制台日志输出接口（Worker 本地同步 override，与沙箱内全局 `console` 共用同一日志流）。
 * 支持任意数量和类型参数（对象、数组、含 stack 的 Error 实例等）。
 */
export interface IExtensionConsoleApi {
  log(...args: unknown[]): void
  warn(...args: unknown[]): void
  error(...args: unknown[]): void
}

export type ExtensionEventListener = (...args: any[]) => unknown

/**
 * 扩展沙箱内的事件总线：仅当前扩展自身可见，不与其他扩展互通。
 * 所有监听在 Worker 本地执行，不走主线程 RPC。
 */
export interface IExtensionEventApi {
  on(eventName: string, listener: ExtensionEventListener): void
  once(eventName: string, listener: ExtensionEventListener): void
  removeListener(eventName: string, listener: ExtensionEventListener): void
  /** 触发事件并返回是否存在监听者；监听者异步执行 */
  emit(eventName: string, ...args: any[]): boolean
}

/** 单个 Steam 用户的启动参数条目 */
export interface IExtensionSteamLaunchOptionsEntry {
  userId: string
  localConfigPath: string
  launchOptions: string
}

/** 单个 Steam 用户启动参数写入失败的信息 */
export interface IExtensionSteamLaunchOptionFailure {
  userId: string
  localConfigPath: string
  message: string
}

/** ensureLaunchOptionArgument 的结果：写入后的全部条目、实际更新的用户、失败项 */
export interface IExtensionSteamEnsureLaunchOptionResult {
  entries: IExtensionSteamLaunchOptionsEntry[]
  updatedUserIds: string[]
  failures: IExtensionSteamLaunchOptionFailure[]
}

/** 交互式归档根目录选择（`type: 'archive_root_select'`）的目标落点选项 */
export interface ArchiveRootTargetOption {
  id: string
  label: string
  description?: string
  /** 目标相对前缀（如 `''` 表示游戏根目录，`'Data'` 表示 `Data/`） */
  destPrefix: string
}

/** 交互式归档根目录选择的结构校验标记（用于 UI 高亮提示所选起点是否包含预期目录或文件） */
export interface ArchiveRootKnownMarkers {
  folders?: string[]
  extensions?: string[]
  rootFilenames?: string[]
}

/** `api.util.ui.request` 内置交互式归档根目录与文件选择弹窗负载（`type: 'archive_root_select'`） */
export interface ArchiveRootUiRequestPayload extends IExtensionUiRequestPayload {
  type: 'archive_root_select'
  description?: string
  modName?: string
  /** 压缩包内相对文件路径列表 */
  files: string[]
  /** 默认建议的归档起点目录前缀（空字符串表示压缩包根） */
  suggestedPrefix?: string
  /** 可选目标落点列表（如游戏根目录 / Data 目录） */
  targets?: ArchiveRootTargetOption[]
  defaultTargetId?: string
  /** 可选结构校验标记 */
  knownMarkers?: ArchiveRootKnownMarkers
}

/** `archive_root_select` 确认时 `response.payload` 的结构 */
export interface ArchiveRootUiResponsePayload {
  /** 用户最终选定的归档目录前缀（空字符串表示压缩包根） */
  prefix: string
  /** 用户选定的目标落点 ID（未传 `targets` 时默认为 `'gameRoot'`） */
  targetId: string
  /** 用户在归档树中勾选的最终文件相对路径列表 */
  selectedFiles: string[]
}

/** ui.request 的弹窗请求负载；appid 由基座注入，extension 自报值不生效 */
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

/** ui.request 的响应；Web 不可用时 action 为 'unavailable' 且 confirmed 为 false */
export interface IExtensionUiResponse {
  requestId: string
  action: string
  confirmed: boolean
  payload?: unknown
}

export interface IExtensionUiRequestOptions {
  /** 等待用户操作的超时；installer/tester 中等待 UI 会占用沙箱回调，建议显式设置 */
  timeoutMs?: number
}

/**
 * 受限门面：扩展只能调用此处声明的宿主能力。
 * 除 events / util.path / util.sanitizeFilename / util.pathPattern / util.console 等 Worker 本地工具外，
 * 其余方法均走 RPC 由主线程白名单解析。
 */
export interface IExtensionApi {
  /** 扩展沙箱内的本地事件总线 */
  events: IExtensionEventApi
  /** 触发事件并收集所有监听者的非空返回值 */
  emitAndAwait<T = any>(eventName: string, ...args: any[]): Promise<T[]>
  /** 注册异步监听者（emitAndAwait 会等待其完成） */
  onAsync(eventName: string, listener: (...args: any[]) => PromiseLike<any> | any): void
  /** 托管部署变更 */
  vfs: IExtensionVfsApi
  /** 加载顺序部署 */
  loadOrder: {
    /** 触发指定 load order provider 的序列化与部署，返回部署后的快照 */
    deploy(providerId: string): Promise<LoadOrderSnapshot>
  }
  util: {
    GameStoreHelper: IGameStoreHelper
    steam: {
      /** 按 appid 查找游戏路径（等价于 GameStoreHelper.findByAppId） */
      findByAppId(appId: string | number): Promise<{ gamePath: string } | null>
      /** 读取所有 Steam 用户针对该游戏的启动参数 */
      getLaunchOptions(appId: string | number): Promise<IExtensionSteamLaunchOptionsEntry[]>
      /** 写入该游戏在所有用户下的启动参数 */
      setLaunchOptions(appId: string | number, launchOptions: string): Promise<IExtensionSteamLaunchOptionsEntry[]>
      /** 确保参数存在：对所有缺失该参数的用户追加写入，返回更新情况 */
      ensureLaunchOptionArgument(appId: string | number, argument: string): Promise<IExtensionSteamEnsureLaunchOptionResult>
      /** 清空该游戏在所有用户下的启动参数 */
      clearLaunchOptions(appId: string | number): Promise<IExtensionSteamLaunchOptionsEntry[]>
      /** 请求 Mod 管理器 UI 拉起 Steam 客户端 */
      launchClient(): Promise<IExtensionUiResponse>
    }
    ui: {
      /** 向 Web 发起弹窗询问（支持通用确认/单选/多选及内置 `archive_root_select`）；非交互批量流程中会以 `MOD_CONFIGURATION_REQUIRED` 拒绝 */
      request(payload: IExtensionUiRequestPayload, options?: IExtensionUiRequestOptions): Promise<IExtensionUiResponse>
      /** 只通知型 UI 事件，无响应 */
      notify(payload: IExtensionUiRequestPayload): void
    }
    /** FOMOD 安装器 UI */
    fomod: FomodExtensionApi
    path: IExtensionPathApi
    fs: IExtensionFsApi
    archive: IExtensionArchiveApi
    fileParseApi: IExtensionFileParseApi
    /** 清洗文件名：替换非法字符、去除尾部点号/空格、规避 Windows 保留设备名 */
    sanitizeFilename(name: unknown, fallback?: string): string
    /** 向内置开发者控制台输出日志（同步本地 override，与全局 console 共享日志流） */
    console: IExtensionConsoleApi
    /**
     * Vortex 常用的路径模板解析（最小实现：仅支持 {gamePath}）
     * @param game 至少需要包含 gamePath
     * @param template 形如 `"{gamePath}/mods"`
     */
    pathPattern: (game: { gamePath?: string }, template: string) => string
  }
}
