/**
 * 游戏注册域：Steam 商店信息、游戏基础描述、外部安装目录与本地 Mod 标记
 */
import type { SteamPrerequisiteRegistration } from './steam-prerequisite'

/** Steam 游戏信息 */
export interface SteamGameInfo {
  appid: number
  folder_path: string
}

/** GameStoreHelper - Steam 游戏商店辅助工具 */
export interface IGameStoreHelper {
  /** 按 appid 查找游戏安装路径；未找到返回 null。内部会自动初始化并刷新商店数据 */
  findByAppId(appId: number | string | Array<number | string>): Promise<{ gamePath: string } | null>
  /** 获取缓存的 Steam 游戏信息（在 Worker 沙箱内通过 RPC 调用返回 Promise） */
  getGameInfoByAppid(appid: number): SteamGameInfo | undefined | Promise<SteamGameInfo | undefined>
  /** 初始化商店数据 */
  initialize(): Promise<void>
  /** 刷新商店数据 */
  refreshStore(): Promise<void>
}

export type LocalModMarkType = 'prerequisite' | 'warning' | 'danger' | 'success'

/** 本地 Mod 列表中的标记（如「前置模组」） */
export interface LocalModMark {
  type: LocalModMarkType
  label: string
}

/** 本地 Mod 列表的 extension 声明条目；重复 modId 以后声明为准 */
export interface LocalModFeature {
  modId: number
  pinned?: boolean
  marked?: boolean
  mark?: LocalModMark
}

/** 受控的已知系统用户根目录标识（用于在游戏目录外安全声明配置/存档目录） */
export type ExternalInstallRootKind =
  | 'documents'
  | 'myGames'
  | 'savedGames'
  | 'localAppData'
  | 'appData'

/**
 * 游戏在游戏目录外拥有的受控目录声明（例如 `My Games\Fallout4`、`LocalAppData\Skyrim Special Edition`）。
 * 必须在已知用户根目录下指定非空相对子路径 `subPath`，不得直接指向用户根目录或系统敏感目录。
 */
export interface ExternalInstallRootDeclaration {
  /** 可选稳定标识；缺省时由基座按 `${root}:${subPath}` 生成 */
  id?: string
  /** 可选展示名称（用于直装目录选择或诊断提示） */
  label?: string
  /** 已知系统用户根目录类型 */
  root: ExternalInstallRootKind
  /** 相对该用户根目录的安全子目录路径（例如 `'Fallout4'`、`'Paradox Interactive/Stellaris/mod'`） */
  subPath: string
}

/** 运行时解析出的允许安装根目录（游戏根目录 + 声明的外部目录 + 通用用户目录） */
export interface AllowedInstallRoot {
  id: string
  kind: 'game' | ExternalInstallRootKind
  label: string
  /** 持久化在部署规格中的逻辑前缀（游戏目录为空串，外部目录形如 `'{myGames}/Fallout4'` 或 `'{documents}'`） */
  tokenPrefix: string
  /** 当前机器解析后的绝对路径 */
  absolutePath: string
  /** 是否位于游戏目录之外 */
  external: boolean
  /** 是否允许直接选择该根目录本身（宽泛用户目录如 `{documents}` 为 false，必须选其子目录） */
  allowRootItself: boolean
  /** 是否由游戏扩展通过 `registerGame({ externalRoots })` 显式声明 */
  declared?: boolean
}

/** 游戏基础描述；id 缺省时由加载流程注入为当前 appid */
export interface GameConfig {
  id?: number | string | 'default'
  /** 解析游戏安装路径；返回 undefined 表示当前环境未安装 */
  queryPath: () => string | undefined | Promise<string | undefined>
  /** Steam 前置条件声明（如官方工具 DLC） */
  steamPrerequisites?: SteamPrerequisiteRegistration[]
  /** 本地 Mod 列表的 extension 声明；重复 modId 以后声明为准。 */
  localModFeatures?: LocalModFeature[]
  /** 可选的游戏外部受控目录声明（如 `My Games\<Game>`、`LocalAppData\<Game>`） */
  externalRoots?: ExternalInstallRootDeclaration[]
  [key: string]: unknown
}
