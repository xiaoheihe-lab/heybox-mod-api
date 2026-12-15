# heybox-mod-api

小黑盒 Mod 管理器插件运行时 API 的 TypeScript 类型声明与开发文档（当前 `v1.25.0`，对齐小黑盒 Mod 管理器插件 `1.25.x`）。游戏扩展（extension）开发者通过 `IExtensionContext` 门面与 Mod 管理器交互，本包提供完整的类型定义与开发指南。

📖 在线文档：<https://xiaoheihe-lab.github.io/heybox-mod-api/>

## 安装

```bash
npm install -D heybox-mod-api
```

## 使用

```ts
import type {
  IExtensionContext,
  IExtensionApi,
  GameConfig,
  ExternalInstallRootDeclaration,
  LoadOrderRegistration,
  FileMergeRegistration,
  ModToolRegistration,
  FomodStepRequest,
  SteamPrerequisiteRegistration,
} from 'heybox-mod-api'
```

也可以按子路径只导入某一类声明：

```ts
import type { GameConfig, ModTypeRule } from 'heybox-mod-api/types'
import type { IExtensionContext, ClientInvokeError } from 'heybox-mod-api/apis'
```

`./apis` 子路径全量再导出 `./types` 的全部类型，并额外提供 `ClientInvokeError` 等客户端调用错误类型。

> 本包为纯 TypeScript 类型声明包（无运行时 JS 代码，零外部类型依赖），导入时请统一使用 `import type`。

## v1.25 核心能力一览

- **Worker 沙箱 + 受控 Node 内置模块**：扩展代码运行在独立 Worker 线程中（打包为 CommonJS），明确开放 `fs` / `fs/promises` / `path` / `os` / `child_process` / `crypto` / `zlib` / `stream` 等 27 个 Node 内置模块及只读 `process`，严禁 `electron` / `vm` / `worker_threads` / 动态 `import()`。
- **游戏外部受控目录（`externalRoots`）**：在 `registerGame({ externalRoots })` 中显式声明位于游戏目录外的配置/存档目录（如 `{myGames}/Fallout4`、`{localAppData}/Skyrim Special Edition`），同时服务于直装路径选择与 VFS 安全守卫。
- **文本文件聚合（`registerFileMerge`）**：在现有 VFS 生命周期内对 INI/XML/JSON 等共享文本文件做原子合并，自动分离原始贡献与生成产物、保留玩家手动编辑基线，并在禁用或加载顺序重排后自动重算。
- **外部 Mod 工具（`registerModTool` / `registerRequiredModTools`）**：统一托管外部可执行工具的启动、单游戏互斥锁、Worker 热重载保活、`beforeRun` / `afterRun` 钩子、用户自定义路径（`customExecutablePath` / `setExtensionToolPath`）、工具层级（`tier: 'core' | 'optional'`）、外站引导链接（`downloadUrl`），以及免进 VFS 的直接安装包（`package`）或站内常规 Mod 安装（`installMod`）与必需前置声明。
- **新一代加载顺序（`registerLoadOrder`）**：支持独立启停单条记录（`allowToggleEnabled` / `savedEnabled`）、外部手动/工具条目（`allowExternalEntries`）、锁定条目位置（`locked`）、槽位编号与标签/告警（`indexLabel` / `badges` / `warning`）、扩展工具栏动作（`actions`）、通配符 `modTypes: ['*']`（覆盖直装 Mod）与来源文件路径映射（`deployedPaths`）。
- **交互式归档选根与冲突共存**：内置 `type: 'archive_root_select'` 归档目录与文件多选弹窗、持久化复用（`DeploymentOptions.storedArchiveRoot`）、取消错误码（`ARCHIVE_ROOT_CANCELLED`），以及文件覆盖共存策略（`DeploymentOptions.conflictStrategy: 'prefer_new' | 'prefer_existing'`）与非交互批量流程守卫（`MOD_CONFIGURATION_REQUIRED`）。
- **受管理部署前置钩子**：`registerManagedDeploymentHook` 扩展为 `beforeEnable` / `beforeDisable` / `beforeUninstall`（失败中止）与 `afterEnable` / `afterDisable` / `afterUninstall`（best-effort）。
- **条件性 Steam 前置与开发控制台**：`SteamPrerequisiteRegistration.isRequired` 支持按当前 Mod 清单动态评估；提供 `api.util.console`、`api.util.fileParseApi.buildXmlFromObject`、`DeploymentOptions.mod` 与 `PostInstallerAttributeContext.gamePath`/`mod`。

## 与 Mod 管理器插件的版本对应

- 本包版本号与小黑盒桌面端 **Mod 管理器插件**能力保持对齐，当前 `1.25.0` 对应 Mod 管理器插件 `1.25.x`；
- 游戏扩展仅通过 `IExtensionContext` / `IExtensionApi` 门面与受控 Node 内置模块运行，不暴露插件内部实例或 Electron；
- 新版本能力（如外部工具多模式安装、交互式选根、文件覆盖共存等）需要对应版本及以上的 Mod 管理器插件支持。

## 目录结构

```text
types/                      # 类型声明，按功能域拆分；index.d.ts 为统一再导出入口
  game.d.ts                 #   游戏注册域：GameConfig, ExternalInstallRootDeclaration, IGameStoreHelper, LocalModFeature
  installer.d.ts            #   安装时序域：DeploymentOptions, InstallInstruction, Installer, 属性抽取
  vfs.d.ts                  #   托管部署域：ManagedDeploymentMutation, FileOverrideConflictStrategy, ManagedDeploymentHookPhase
  file-merge.d.ts           #   文件合并域：FileMergeRegistration, FileMergeContext, FileMergeResult
  mod-tool.d.ts             #   外部工具域：ModToolRegistration, ModToolPackageSpec, ModToolInstallModSpec, ModToolSnapshot
  load-order.d.ts           #   加载顺序域：LoadOrderRegistration, LoadOrderEntry, LoadOrderSnapshot
  fomod.d.ts                #   FOMOD 安装向导域
  steam-prerequisite.d.ts   #   Steam 前置条件（官方工具 DLC）域
  api.d.ts                  #   门面 API 域：IExtensionApi 及其工具子面
  context.d.ts              #   扩展门面域：IExtensionContext, ExtensionMain
apis/                       # 门面接口再导出 + ClientInvokeError
docs/                       # 仓库内分域 Markdown 文档
docs-site/                  # 交互式文档站点（VitePress + Mermaid + 本地全文搜索）
.github/workflows/          # GitHub Pages 自动部署
```

## 文档站点

- 在线文档（GitHub Pages）：<https://xiaoheihe-lab.github.io/heybox-mod-api/>（推送到 `main` 自动构建发布）
- 本地预览：`cd docs-site && npm install && npm run dev`
- 站点 `base` 默认为 `/heybox-mod-api/`，可通过环境变量 `DOCS_BASE_PATH` 覆盖

## 发布

```bash
npm publish              # 正式版，默认 latest
npm publish --tag alpha  # 预发布版（如 1.25.0-alpha.x），不打 latest
```

预发布版本不会被 `^1.x` 范围匹配，消费方需精确锁定版本号。

## 许可

ISC
