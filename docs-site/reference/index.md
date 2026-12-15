# API 参考总览

本参考文档严格对齐 `heybox-mod-api` `v1.25.0`（小黑盒 Mod 管理器 `1.25.x` / `@heybox/hb-pc-mod-sdk`），按 `context` 门面、`api` 工具面与 `types` 类型域三组组织。

## 扩展门面 `IExtensionContext`

| 方法 | 核心职责 | 版本说明 |
| --- | --- | --- |
| [registerGame](/reference/context/registerGame) | 注册游戏发现逻辑、外部受控目录、Steam 前置与本地 Mod 标记 | `externalRoots` (1.19+) |
| [registerModType](/reference/context/registerModType) | 声明 Mod 类型与目标安装路径模板 | 常用 |
| [registerInstaller](/reference/context/registerInstaller) | 匹配压缩包并生成声明式安装指令 | `mod` / `conflictStrategy` / `storedArchiveRoot` |
| [registerAttributeExtractor](/reference/context/registerAttributeExtractor) | Vortex 风格属性抽取器 | 兼容 |
| [registerPostInstallerAttributeExtractor](/reference/context/registerPostInstallerAttributeExtractor) | 在 ModType 路由后、VFS 落盘前提取持久化属性 | `gamePath` / `mod` (1.19+) |
| [registerManagedDeploymentHook](/reference/context/registerManagedDeploymentHook) | 受管理部署前/后置钩子（`before*` 失败中止、`after*` best-effort） | `before*` (1.19+) |
| [registerFileMerge](/reference/context/registerFileMerge) | 文本文件原子聚合（INI / XML / JSON，自动保留基线） | **新增 (1.19+)** |
| [registerLoadOrder](/reference/context/registerLoadOrder) | 游戏级加载顺序编排（独立开关、通配符 `'*'`、外部/锁定条目、槽位/标签/动作） | **大幅增强** |
| [registerModTool](/reference/context/registerModTool) | 外部 Mod 工具托管、单游戏互斥、自定义路径与 `package`/`installMod`/`downloadUrl` | **新增 / 1.25 增强** |
| [registerRequiredModTools](/reference/context/registerRequiredModTools) | 声明指定外部工具为游戏必需前置 | **新增 (1.19+)** |
| [registerExtensionAction](/reference/context/registerExtensionAction) | 注册可供 Web 侧或 LoadOrder 工具栏调用的扩展动作 | 常用 |
| [registerAction 与 once](/reference/context/registerAction) | Vortex 兼容占位签名与旧初始化 helper | 兼容 / 弃用 |

## 工具面 `context.api`

| 子面 | 位置 | 说明 |
| --- | --- | --- |
| [events 事件总线](/reference/api/events) | Worker 本地 | `events` / `onAsync` / `emitAndAwait` 扩展内事件通信 |
| [steam 启动与游戏](/reference/api/steam) | 主线程 RPC | Steam 安装发现、启动参数读写与拉起客户端 |
| [ui 弹窗与通知](/reference/api/ui) | 主线程 RPC | 通用确认/单选/多选弹窗、内置 `archive_root_select` 选根弹窗与单向通知 |
| [fomod 安装向导](/reference/api/fomod) | 主线程 RPC | 分步向导 UI、会话关闭与游戏目录依赖检测 |
| [path 与 fs](/reference/api/path-fs) | 本地 / RPC | 路径工具与主线程受限只读 `fs`（复杂读写可用 Node `fs`） |
| [archive 压缩包](/reference/api/archive) | 主线程 RPC | zip / rar / 7z 解压与列目录 |
| [vfs 与 loadOrder](/reference/api/vfs-loadorder) | 主线程 RPC | 事务式托管部署变更与加载顺序串行部署入口 |
| [console、XML 与其他工具](/reference/api/util-misc) | 本地 / RPC | `util.console`、`GameStoreHelper`、`fileParseApi`、`sanitizeFilename`、`pathPattern` |

## 类型域 `types/`

- [game 游戏与外部目录](/reference/types/game)：`GameConfig`、`ExternalInstallRootDeclaration`、`AllowedInstallRoot`、`IGameStoreHelper`、`LocalModFeature`
- [installer 安装与指令](/reference/types/installer)：`DeploymentOptions`（含 `conflictStrategy` / `storedArchiveRoot`）、`InstallInstruction`、`InstallerResult`、`FinalFileInstruction`、`PostInstallerAttributeContext`
- [vfs 托管部署与钩子](/reference/types/vfs)：`ManagedDeploymentMutation`、`FileOverrideConflictStrategy`、`FileOverrideRules`、`ManagedDeploymentHookPhase`、`ManagedDeploymentHookPayload`
- [file-merge 文本合并](/reference/types/file-merge)：`FileMergeRegistration`、`FileMergeContext`、`FileMergeResult`
- [mod-tool 外部工具](/reference/types/mod-tool)：`ModToolRegistration`、`ModToolPackageSpec`、`ModToolInstallModSpec`、`ModToolTier`、`ModToolSnapshot`
- [load-order 加载顺序](/reference/types/load-order)：`LoadOrderRegistration`、`LoadOrderContext`、`LoadOrderEntry`、`LoadOrderSnapshot`
- [fomod 安装向导](/reference/types/fomod)：`FomodExtensionApi`、`FomodStepRequest`、`FomodStoredState`
- [steam-prerequisite 前置条件](/reference/types/steam-prerequisite)：`SteamPrerequisiteRegistration`、`SteamPrerequisiteCheckContext`、`SteamPrerequisiteSnapshot`
- [api 门面工具](/reference/types/api)：`IExtensionApi`、`IExtensionConsoleApi`、`IExtensionFileParseApi`、`IExtensionArchiveApi`
- [ClientInvokeError](/reference/types/client-invoke-error)：客户端调用结构化错误类型
