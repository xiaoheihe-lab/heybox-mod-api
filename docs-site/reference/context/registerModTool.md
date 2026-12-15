# registerModTool

> **SDK 1.19+ 新增 / v1.25 增强**：注册游戏外部 Mod 工具（如脚本扩展器、排序器、网格/动画生成器），由基座统一接管进程启动、单游戏互斥锁、Worker 热重载保活、UI 状态展示、用户自定义路径以及多模式安装（免 VFS 直接安装包 `package`、站内常规 Mod `installMod` 或外部下载引导 `downloadUrl`）。

## 签名

```ts
registerModTool(options: ModToolRegistration): void
```

## 参数

`ModToolRegistration` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 工具唯一标识（同游戏内不可重复） |
| `title` | `string` | 共享本地工具栏中的展示名称 |
| `package` | [ModToolPackageSpec](/reference/types/mod-tool#modtoolpackagespec) | 可选直接安装包声明（直接解压至游戏子目录，不进 VFS / HashPool；与 `installMod` 互斥） |
| `installMod` | [ModToolInstallModSpec](/reference/types/mod-tool#modtoolinstallmodspec) | **v1.25 新增**：可选站内常规 Mod 安装声明（归档进入 VFS 与本地模组列表，工具箱仍按独立探针启动；与 `package` 互斥） |
| `downloadUrl` | `string` | **v1.25 新增**：官方或外站下载引导链接（须为 `https://`、`http://` 或 `steam://`） |
| `tier` | [ModToolTier](/reference/types/mod-tool#modtooltier) | **v1.25 新增**：工具展示层级，默认 `'core'` 直显；`'optional'` 未安装且无告警时折叠收纳 |
| `executable` | `(ctx: ModToolContext) => Promise<ModToolExecutable> \| ModToolExecutable` | 返回 `{ path, args?, cwd? }`，SDK 以 `shell: false` 启动（若用户设置了自定义路径会经 `ctx.customExecutablePath` 传入） |
| `status` | `(ctx: ModToolContext) => Promise<Record<string, unknown>> \| Record<string, unknown>` | 可选状态探测；支持 `installed`、`executablePath`、`attention`、`message`、`outputs`（`{ name, sources, missing }[]`） |
| `afterInstall` | `(ctx: ModToolContext) => Promise<void> \| void` | 可选：`package` 原子落盘后、安装探针最终校验前执行 |
| `beforeRun` | `(ctx: ModToolContext) => Promise<void> \| void` | 可选：等待在途 Mod 修改完成后、拉起进程前执行（适合触发 `loadOrder.deploy` 或写配置） |
| `afterRun` | `(ctx: ModToolContext & { exitCode: number \| null }) => Promise<void> \| void` | 可选：子进程退出后执行，期间互斥锁与 Worker 保活仍保持 |

## 示例

```ts
import path from 'node:path'

context.registerModTool({
  id: 'xedit',
  title: 'FO4Edit',
  package: {
    source: { kind: 'heybox', modId: 300123 },
    installDir: 'Tools/FO4Edit',
    probeFiles: ['FO4Edit.exe'],
    preserveFiles: ['FO4Edit.ini'],
    excludeFiles: ['changelog.txt'],
  },
  beforeRun: async () => {
    await context.api.loadOrder.deploy('bethesda-plugins')
  },
  executable: async ({ gamePath }) => ({
    path: path.join(gamePath, 'Tools', 'FO4Edit', 'FO4Edit.exe'),
    cwd: path.join(gamePath, 'Tools', 'FO4Edit'),
    args: [],
  }),
  afterRun: async ({ exitCode }) => {
    context.api.util.console.log('FO4Edit 退出', { exitCode })
  },
})
```

## 内置动作与生命周期保障

注册工具后，基座自动在 `GameContext` 上挂载共享 UI 所需的内置动作（无需扩展手动注册）：

- `getExtensionTools` → `ModToolSnapshot[]`
- `runExtensionTool(toolId)` → `{ started: true, pid? }`
- `setExtensionToolPath(toolId, executablePath)` → 持久化或清除用户手动指定的工具可执行文件路径，返回最新 `ModToolSnapshot[]`
- `uninstallExtensionTool(toolId)` → `{ id, uninstalled: true }`

安全与并发规则：

- **单游戏严格互斥**：同一游戏同时只允许运行一个工具；运行及 `afterRun` 期间，Mod 启停/卸载/重配置、排序保存与工具安装/卸载均返回 `MOD_TOOL_BUSY`。
- **Worker 保活**：运行工具或安装工具包期间，SDK 持有 Worker 租约，热重载请求自动排队直至 `afterRun` / `afterInstall` 完成；即使用户关闭 Mod 管理器窗口，引擎 `hasPendingWork` 也会等待结果钩子收尾。
- **安装包原子替换（`package`）**：按 `rootAnchor`（缺省取 `probeFiles[0]`）剥离多余包装层，校验 `probeFiles`，移除 `excludeFiles`，拷贝旧目录 `preserveFiles`，原子切换并在失败时回滚备份。
- **自定义路径优先级**：用户经 `setExtensionToolPath` 指定有效文件后，SDK 会经 `context.customExecutablePath` 传给回调，并在启动时优先采用该路径（同时保留 `executable()` 返回的 `args`）；若自定义路径文件缺失，快照标记 `customExecutableMissing: true` 且 `installed: false`。

## 相关页面

- [registerRequiredModTools](/reference/context/registerRequiredModTools)
- [ModToolRegistration 类型参考](/reference/types/mod-tool)
