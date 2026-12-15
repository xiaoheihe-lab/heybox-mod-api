# IExtensionContext 门面

扩展入口签名：`export default function main(context: IExtensionContext): void | Promise<void>`。

`context` 提供的全部能力（12 个注册/兼容方法 + `api` 工具面）：

| 方法 | 作用 |
| --- | --- |
| `registerGame(config)` | 注册当前扩展负责的游戏（`queryPath`、`externalRoots`、`steamPrerequisites`、`localModFeatures`）；**必须最先调用** |
| `registerModType(...)` | 声明 Mod 类型与目标路径模板（支持 Vortex 六参重载与旧式三参重载） |
| `registerInstaller(typeId, priority, test, install)` | 声明某 `modType` 的安装匹配器与指令生成器 |
| `registerAttributeExtractor(priority, extractor)` | Vortex 风格属性抽取器 |
| `registerPostInstallerAttributeExtractor(priority, extractor)` | 在安装指令生成且完成 ModType 路由后、VFS 落地前提取持久化属性 |
| `registerManagedDeploymentHook(phase, options, callback)` | 托管部署生命周期钩子：`beforeEnable`/`beforeDisable`/`beforeUninstall`（失败中止）与 `afterEnable`/`afterDisable`/`afterUninstall`（best-effort） |
| `registerLoadOrder(options)` | 注册游戏级加载顺序 provider（支持独立开关、外部/锁定条目、槽位/标签/告警与工具栏动作） |
| `registerFileMerge(options)` | 注册文本文件聚合器（在 enable / disable / 排序后原子合并共享文本文件） |
| `registerModTool(options)` | 注册外部 Mod 工具（支持运行互斥、结果钩子与免 VFS 直接安装包） |
| `registerRequiredModTools(toolIds)` | 将指定外部工具声明为游戏必需前置工具 |
| `registerExtensionAction(gameId, actionName, callback)` | 注册可供 Web 侧或 LoadOrder 工具栏调用的扩展动作 |
| `registerAction(...)` | Vortex UI 兼容占位签名（不进入 Web 可调用动作表） |
| `once(fn)` | 兼容旧扩展的立即执行一次 helper（已弃用） |
| `api` | `IExtensionApi` 工具门面 |

> 除 `registerGame` 外，其他注册方法均须在 `registerGame` 之后调用，否则主线程会因找不到 `GameContext` 而抛错。
