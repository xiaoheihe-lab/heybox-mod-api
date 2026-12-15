# v1.25 变更与迁移指南

`heybox-mod-api` `1.25.0` 全面对齐当前小黑盒 Mod 管理器（`1.25.x` / `@heybox/hb-pc-mod-sdk`）的扩展运行时能力，包含 Bethesda 系列通用适配、外部工具多模式安装与自定义路径、文件覆盖共存、交互式归档选根与新一代加载顺序。本文总结相较于 `1.17.x` 的所有新增能力、类型演进与行为修正。

## 新增能力速览

| 领域 | 新增 API / 类型 | 说明 |
| --- | --- | --- |
| **Worker Node 运行时** | 27 个 Node 内置模块 + 只读 `process` | 明确开放 `fs`、`fs/promises`、`path`、`os`、`child_process`、`crypto`、`zlib` 等内置模块，仍严格禁止 `electron`、`vm`、`worker_threads` 与动态 `import()` |
| **游戏外部受控目录** | `GameConfig.externalRoots`、`ExternalInstallRootDeclaration`、`ExternalInstallRootKind`、`AllowedInstallRoot` | 在 `registerGame` 中显式声明 `myGames` / `documents` / `savedGames` / `localAppData` / `appData` 下的受控子目录 |
| **文本文件合并** | `context.registerFileMerge`、`FileMergeRegistration`、`FileMergeContext`、`FileMergeResult` | 在 VFS 事务内原子合并共享文本文件，支持 `baseData` 基线刷新、`utf8`/`utf16le` 编码与排序后自动重建 |
| **外部 Mod 工具** | `context.registerModTool`、`context.registerRequiredModTools`、`ModToolRegistration`、`ModToolPackageSpec`、`ModToolInstallModSpec`、`ModToolTier`、`ModToolSnapshot` | 托管外部工具启动、单游戏互斥锁、Worker 保活、免 VFS 直接安装包（`package`）、站内常规 Mod 安装（`installMod`）、官方/外站引导链接（`downloadUrl`）、工具层级（`tier`）、用户自定义路径（`customExecutablePath` / `setExtensionToolPath`）与必需前置检测 |
| **Load Order 增强** | `modTypes: ['*']`、`deployedPaths`、`allowExternalEntries`、`external`、`locked`、`allowToggleEnabled`、`savedEnabled`、`canToggle`、`deploymentStatus`、`indexLabel`、`badges`、`warning`、`actions` | 全面支持通配符覆盖直装 Mod、插件级独立启停、槽位号、标签/告警、锁定条目、外部条目与排序弹窗扩展动作栏 |
| **交互式归档选根** | `ArchiveRootUiRequestPayload`、`ArchiveRootUiResponsePayload`、`DeploymentOptions.storedArchiveRoot`、`ARCHIVE_ROOT_CANCELLED` | `api.util.ui.request` 内置 `type: 'archive_root_select'` 归档树选根与多选文件弹窗；通过 `attribute('archiveRoot')` 持久化并在重复启用时由 SDK 注入 `storedArchiveRoot` 静默复用 |
| **文件覆盖共存策略** | `FileOverrideConflictStrategy`、`FileOverrideRules`、`DeploymentOptions.conflictStrategy` | 支持 `prefer_new` / `prefer_existing` 冲突共存与优先级记录，无需强行覆盖或中断安装 |
| **前置托管部署钩子** | `ManagedDeploymentHookPhase` 新增 `beforeEnable` / `beforeDisable` / `beforeUninstall`、`ManagedDeploymentHookPayload` | 前置钩子在写盘前执行且抛错中止操作；后置 `after*` 钩子保持 best-effort 语义 |
| **条件性 Steam 前置** | `SteamPrerequisiteRegistration.isRequired`、`SteamPrerequisiteCheckContext.mods`、`SteamPrerequisiteCheckReason` 新增 `'mod-change'` | 按当前已注册 Mod 清单动态决定是否要求安装官方 DLC/工具 |
| **Installer 与属性抽取** | `DeploymentOptions.mod`、`PostInstallerAttributeContext.gamePath` / `mod`、`InstallInstruction` / `InstallerResult` | SDK 注入真实 Mod 身份与游戏根路径，无需再从 staging 路径猜测 |
| **非交互模式守卫** | `MOD_CONFIGURATION_REQUIRED` | 在合集/批量安装等非交互流程中，`api.util.ui.request` 与 `api.util.fomod.requestStep` 会直接以 `MOD_CONFIGURATION_REQUIRED` 拒绝 |
| **工具面 API** | `api.util.console`、`api.util.fileParseApi.buildXmlFromObject` | 新增内置开发控制台日志接口与 XML 对象序列化能力 |

## 行为与文档口径修正

1. **`api.util.fomod.resolveFileDependencies(paths)`**：该方法经主线程 RPC 检查**游戏根目录（`gamePath`）下的相对路径**是否存在（`'Active' | 'Missing'`），而非检查扩展 bundle 内文件；禁止绝对路径与 `..` 路径穿越。
2. **`registerManagedDeploymentHook` 失败语义**：
   - `beforeEnable` / `beforeDisable` / `beforeUninstall` 抛错会**中止**本次操作；
   - `afterEnable` / `afterDisable` / `afterUninstall` 为 **best-effort**（记录警告日志，不回滚已完成 VFS 落盘）。
3. **`GameConfig.gamePath` 已废弃**：Worker 序列化 `registerGame(config)` 时会删除静态 `gamePath`，请统一通过 `queryPath()` 动态返回。
4. **`GameStoreHelper.getGameInfoByAppid` 异步化**：在 Worker 沙箱内通过 `context.api` RPC 调用时返回 `Promise<SteamGameInfo | undefined>`，建议统一使用 `await`。
5. **`registerModTool` 的 `package` 与 `installMod` 互斥**：同一个工具不可同时声明 `package` 和 `installMod`；内置保留动作名新增 `setExtensionToolPath`。

## 从旧版本升级检查清单

- [ ] 将 `devDependencies` 中的 `heybox-mod-api` 升级至 `1.25.0`。
- [ ] 检查扩展构建配置：确保产物为单文件 CommonJS，且仅将允许的 27 个 Node 内置模块设为 `external`。
- [ ] 若扩展向游戏目录外的 `My Games` / `Documents` / `LocalAppData` 写文件，在 `registerGame({ externalRoots })` 中显式声明，消除未登记告警。
- [ ] 若多个 Mod 共享修改同一 INI/XML 文件，迁移至 `registerFileMerge` 并在对应指令上显式声明 `conflictPolicy: 'overwrite'`。
- [ ] 若扩展注册了外部工具，按需补充 `installMod` / `downloadUrl` / `tier` 并在 `status` / `executable` 中适配 `context.customExecutablePath` 与 `status().executablePath`。
- [ ] 若安装器依赖弹窗选择归档目录，优先使用内置 `type: 'archive_root_select'` 并通过 `storedArchiveRoot` 静默复用，同时正确透传 `MOD_CONFIGURATION_REQUIRED` 或抛出 `ARCHIVE_ROOT_CANCELLED`。
