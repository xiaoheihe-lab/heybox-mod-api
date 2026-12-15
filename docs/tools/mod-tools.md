# 外部 Mod 工具（Mod Tools）

`context.registerModTool(options)` 与 `context.registerRequiredModTools(toolIds)` 提供统一的外部工具托管、多模式安装部署（免进 VFS 直接安装包 / 站内常规 Mod / 外部下载引导）、自定义路径覆盖与前置依赖检测能力（适用于 SKSE/F4SE、xEdit、LOOT、FNIS/Nemesis、BodySlide、REDmod CLI 等）。

## 注册示例

```ts
import path from 'node:path'

context.registerModTool({
  id: 'example-tool',
  title: 'Example Tool',
  // 可选：工具展示层级（默认 'core'；'optional' 未安装且无告警时折叠收纳）
  tier: 'core',
  // 可选：官方或外站下载引导链接（支持 https://、http:// 或 steam://）
  downloadUrl: 'https://example.com/example-tool',
  // 方式 A：声明免进 VFS / HashPool 的直接安装包（与 installMod 互斥）
  package: {
    source: { kind: 'heybox', modId: 123456, fileId: 789012 },
    installDir: 'Tools/ExampleTool',
    probeFiles: ['ExampleTool.exe'],
    rootAnchor: 'ExampleTool.exe',      // 省略时默认取 probeFiles[0]
    preserveFiles: ['settings.ini'],    // 更新/重装时从旧目录保留的用户文件
    excludeFiles: ['README.txt'],       // 解压后忽略删除的归档文件
  },
  // 方式 B：走站内常规 Mod 链路安装（归档进入 VFS 与本地模组列表；与 package 互斥）
  // installMod: { source: 'heybox', modId: 123456, fileId: 789012 },
  status: async ({ gamePath, mods, customExecutablePath }) => ({
    installed: true,
    executablePath: customExecutablePath || path.join(gamePath, 'Tools', 'ExampleTool', 'ExampleTool.exe'),
    attention: false,
    message: '工具已就绪',
    outputs: [{ name: 'patch.esp', sources: ['mod_1'], missing: false }],
  }),
  afterInstall: async ({ gamePath }) => {
    // package 落盘后、安装探针最终校验前执行
  },
  beforeRun: async ({ gamePath, mods, customExecutablePath }) => {
    // 启动前准备：校验前置、触发 loadOrder.deploy、写工具配置文件
  },
  executable: async ({ gamePath, customExecutablePath }) => ({
    path: customExecutablePath || path.join(gamePath, 'Tools', 'ExampleTool', 'ExampleTool.exe'),
    cwd: path.join(gamePath, 'Tools', 'ExampleTool'),
    args: ['--silent'],
  }),
  afterRun: async ({ gamePath, mods, exitCode }) => {
    // 退出后读取输出清单（注意：exitCode 非 0 时 SDK 也会记录失败信息）
  },
})

// 可选：把部分已注册（或待注册）工具标记为游戏必需前置
context.registerRequiredModTools(['example-tool'])
```

## 内置扩展动作（自动挂在 `GameContext`）

注册工具后，共享 UI 通过既有的 `callExtensionAction` 调用以下内置动作，扩展无需重复注册同名动作：

- `getExtensionTools`：返回 `ModToolSnapshot[]`（含 `running`、`installed`、`required`、`hasPackage`、`installMode`、`sourceKind`、`sourceModId`、`sourceFileId`、`downloadUrl`、`tier`、`customExecutablePath`、`customExecutableMissing`、`resolvedExecutablePath`、`error`、`status`）。
- `runExtensionTool(toolId)`：排队等待已有 Mod 修改完成 → 执行 `beforeRun` → 以 `shell: false` 拉起子进程并立即返回 `{ started: true, pid }` → 退出后执行 `afterRun`。
- `setExtensionToolPath(toolId, executablePath)`：将用户手动指定的工具可执行文件路径持久化到 manifest（传入空值/null 恢复自动检测），并返回最新 `ModToolSnapshot[]`。
- `uninstallExtensionTool(toolId)`：卸载已声明 `package` 的工具目录并返回 `{ id, uninstalled: true }`。
- `getExtensionRequiredMods`：检测所有通过 `registerRequiredModTools` 标记的必需工具安装状态，缺失时返回结构化 `EXTENSION_REQUIRED_MODS_MISSING`。

## 生命周期、互斥与保活规则

- **单游戏严格互斥**：同一游戏同时只允许运行一个工具；工具运行中及 `afterRun` 完成前，所有 Mod 启用/禁用/卸载/重配置、排序保存及工具重装/卸载均返回 `MOD_TOOL_BUSY`。
- **Worker 保活与热重载排队**：工具启动或安装包解压期间，SDK 自动持有适配器 Worker 引用计数，阻止开发期热重载打断 `afterRun` / `afterInstall` 回调。
- **两种站内安装模式（互斥）**：
  - `package`（`installMode: 'package'`）：解压至同级临时 staging 目录 → 按 `rootAnchor` 剥离多余包装层 → 校验 `probeFiles` → 清理 `excludeFiles` → 拷贝旧目录 `preserveFiles` → 备份旧目录并原子替换，失败自动回滚；不进 HashPool 与本地模组列表。
  - `installMod`（`installMode: 'mod'`）：通过站内常规 Mod 链路安装并显示在本地模组列表中，工具箱上方仍通过独立可执行文件探针及自定义路径判断就绪与启动。
- **用户自定义可执行文件路径**：当用户通过 `setExtensionToolPath` 指定路径且文件存在时，SDK 会经 `context.customExecutablePath` 透传给回调；若 `executable()` 返回的路径与自定义路径不一致，SDK 会优先使用自定义路径启动并保留 `executable()` 返回的 `args`。自定义路径对应的文件丢失时，快照会标记 `customExecutableMissing: true` 且 `installed: false`。
- **状态展示约定**：`status()` 返回对象支持 `installed`（布尔值，优先于 `package` 探针，但若配置了自定义路径则以自定义路径存在性为准）、`executablePath`（供快照生成 `resolvedExecutablePath`）、`attention`、`message`、`outputs`（`Array<{ name, sources, missing }>`）。
