# 复杂游戏适配器实战（Bethesda / REDmod 级）

本文面向需要管理 **用户文档配置目录、共享 INI/XML 文本合并、带独立开关与槽位的插件排序、以及外部脚本扩展/生成工具** 的游戏适配器（例如 Fallout 4、Skyrim SE、Starfield、Cyberpunk 2077 等），展示 v1.25 各项能力的标准组合方式。

## 1. 声明外部受控目录（`externalRoots`）

如果游戏需要把配置文件、插件列表或 Mod 落到游戏安装目录之外（如 `My Games\Fallout4`、`LocalAppData\Fallout4`），应在 `registerGame` 中显式声明 `externalRoots`：

```ts
context.registerGame({
  id: 377160,
  queryPath: async () => (await context.api.util.GameStoreHelper.findByAppId(377160))?.gamePath,
  externalRoots: [
    {
      id: 'mygames',
      label: '文档 / My Games / Fallout4',
      root: 'myGames',
      subPath: 'Fallout4',
    },
    {
      id: 'localappdata',
      label: 'LocalAppData / Fallout4',
      root: 'localAppData',
      subPath: 'Fallout4',
    },
  ],
})
```

这样有两重收益：
- 玩家使用「直装/本地导入」时，UI 会自动展示声明好的外部目录供一键选择，并持久化为 `{myGames}/Fallout4` 等跨机器逻辑前缀；
- 适配器通过 `registerModType` 或 `copy` 绝对路径写入这些外部目录时，可通过 VFS 外部路径安全守卫而不触发告警。

## 2. 共享文本文件聚合（`registerFileMerge`）

当多个 Mod 都需要修改同一个 INI / XML / JSON 配置文件时，不要用普通覆盖（会触发冲突提示或互相抹掉配置），也不要在 `afterEnable` 里手写文本拼接（缺乏 VFS 备份和事务回滚）。

正确做法是**两步配合**：

### 第一步：在 Installer 指令上声明 `conflictPolicy: 'overwrite'`

```ts
{
  type: 'copy',
  source: file,
  destination: 'Fallout4Custom.ini',
  // 仅对交由 FileMerge 接管的共享文件声明 overwrite
  conflictPolicy: 'overwrite',
}
```

### 第二步：注册 `registerFileMerge`

```ts
import fs from 'node:fs/promises'
import path from 'node:path'

context.registerFileMerge({
  id: 'fallout4-custom-ini',
  test: (targetPath) => path.basename(targetPath).toLowerCase() === 'fallout4custom.ini',
  merge: async ({ baseFile, previousFile, liveFile, files, state }) => {
    const baseText = baseFile ? await fs.readFile(baseFile, 'utf8') : ''
    // 可选：对比 previousFile 与 liveFile，吸收玩家在两次部署之间手动改过的配置，返回到 baseData
    const contributions = await Promise.all(
      files.map(async (item) => ({
        modKey: item.modKey,
        content: await fs.readFile(item.path, 'utf8'),
      })),
    )
    const merged = mergeIniSections(baseText, contributions)
    return {
      data: merged,
      encoding: 'utf8',
      // 若希望把玩家最新改动持久化到原版基线，可返回 baseData
      state: { mergedCount: contributions.length, prevVersion: state?.version ?? 1 },
    }
  },
})
```

::: tip FileMerge 自动帮你解决的问题
- 每次 `merge()` 拿到的 `files[]` 都是不可变的原始贡献，绝不会叠加旧的合并输出；
- 禁用中间任意一个 Mod（即使不在栈顶），SDK 会自动移除该贡献并重算；
- 最后一个 Mod 禁用后，自动还原 `baseFile`（或更新后的 `baseData`）；
- 加载顺序重排并完成 `serializeLoadOrder` 后，SDK 会在同一队列内自动触发 `reason: 'reorder'` 重建。
:::

## 3. 新一代插件加载顺序（`registerLoadOrder`）

针对 Bethesda `.esm`/`.esp`/`.esl` 等复杂插件列表，可开启全部展示与交互增强字段：

```ts
import path from 'node:path'
import type { LoadOrderEntry } from 'heybox-mod-api'

context.registerLoadOrder({
  id: 'bethesda-plugins',
  gameId: 377160,
  title: '插件加载顺序 (Plugins.txt)',
  usageInstructions: [
    '越靠后的插件越晚加载，同名记录将覆盖靠前的插件',
    '官方主文件（.esm）已锁定，无法移动或关闭',
  ],
  modTypes: ['fallout4-data'],
  allowExternalEntries: true,   // 允许列出手动安装或官方 DLC 插件
  allowToggleEnabled: true,     // 允许在排序弹窗独立启停单个插件
  actions: [
    { id: 'sort-masters', label: '按依赖重排', actionName: 'sortPluginsByMasters' },
  ],
  async deserializeLoadOrder({ gamePath, mods, savedOrder, savedEnabled, deploymentStatus }) {
    // 1. 通过 mods[].deployedPaths 把磁盘插件关联回所属 Mod
    const ownerByPlugin = new Map<string, { modKey: string; enabled: boolean }>()
    for (const mod of mods) {
      for (const rel of mod.deployedPaths ?? []) {
        if (/\.(esm|esp|esl)$/i.test(rel)) {
          ownerByPlugin.set(path.basename(rel).toLowerCase(), {
            modKey: mod.modKey,
            enabled: mod.enabled,
          })
        }
      }
    }

    // 2. 构建条目：支持 locked、external、indexLabel、badges、warning、canToggle
    const entries: LoadOrderEntry[] = buildPluginEntries({
      gamePath,
      ownerByPlugin,
      savedOrder,
      savedEnabled,
      // 当上次部署失败/待重试时，优先按 savedOrder 恢复，不让磁盘旧文件覆盖待重试顺序
      preferSavedOrder: deploymentStatus === 'failed' || deploymentStatus === 'dirty',
    })
    return entries
  },
  validate(_previous, current) {
    // 自定义领域校验（例如检查主文件是否在子插件之前；ID 完整与 locked 已由 SDK 校验）
    assertMastersBeforeDependents(current)
  },
  async serializeLoadOrder(entries, { gamePath }) {
    // 原子写入 Plugins.txt / loadorder.txt
    await writePluginsTxt(gamePath, entries)
  },
})
```

当 `allowToggleEnabled: true` 或条目含 `indexLabel` / `badges` / `warning` 时，`serializeLoadOrder` 成功后 SDK 会自动以 `reason: 'refresh'` 重建一次条目展示元数据（不递增 `revision`），让十六进制槽位和缺失主文件告警立即刷新。

## 4. 外部 Mod 工具箱与必需前置（`registerModTool` / `registerRequiredModTools`）

对于 F4SE / SKSE / xEdit / BodySlide / FNIS / Nemesis 等外部工具，使用 `registerModTool` 统一接入共享本地工具栏：

```ts
import fs from 'node:fs/promises'
import path from 'node:path'

context.registerModTool({
  id: 'bodyslide',
  title: 'BodySlide and Outfit Studio',
  tier: 'optional',
  downloadUrl: 'https://www.nexusmods.com/fallout4/mods/25',
  // 方式 A：声明免进 VFS 的直接安装包（若工具适合作为普通 Mod 管理，也可改用互斥的 installMod）
  package: {
    source: { kind: 'heybox', modId: 204800 },
    installDir: 'Tools/BodySlide',
    probeFiles: ['BodySlide x64.exe'],
    rootAnchor: 'BodySlide x64.exe',
    preserveFiles: ['Config.xml', 'SliderPresets'],
    excludeFiles: ['README.txt'],
  },
  status: async ({ gamePath, customExecutablePath }) => {
    const exe = customExecutablePath || path.join(gamePath, 'Tools', 'BodySlide', 'BodySlide x64.exe')
    const installed = await fs.stat(exe).then((s) => s.isFile()).catch(() => false)
    return {
      installed,
      executablePath: installed ? exe : undefined,
      attention: !installed,
      message: installed ? '可启动生成服装网格' : '尚未安装 BodySlide',
    }
  },
  beforeRun: async () => {
    // 运行工具前先确保当前加载顺序已落盘
    await context.api.loadOrder.deploy('bethesda-plugins')
  },
  executable: async ({ gamePath, customExecutablePath }) => {
    const exe = customExecutablePath || path.join(gamePath, 'Tools', 'BodySlide', 'BodySlide x64.exe')
    return {
      path: exe,
      cwd: path.dirname(exe),
      args: [],
    }
  },
  afterRun: async ({ exitCode }) => {
    context.api.util.console.log('BodySlide 已退出', { exitCode })
  },
})

// 若某些工具属于游戏必需前置，额外声明即可（支持部分必选、其余可选）
context.registerRequiredModTools(['f4se-loader'])
```

## 5. 部署前保护外部工具状态（`beforeEnable` / `beforeDisable`）

如果外部工具会维护自己的配置文件，且在 VFS 启停 Mod 前需要做备份或前置拦截，使用前置托管钩子：

```ts
context.registerManagedDeploymentHook('beforeEnable', { modType: 'fallout4-data' }, async ({ gamePath, modKey }) => {
  await snapshotExternalToolConfig(gamePath, modKey)
})
```

前置钩子抛错会直接中止本次受管理操作，避免破坏用户环境。

## 6. 不规范压缩包的交互式选根（`archive_root_select`）

当 Bethesda 等游戏的 Mod 压缩包存在多余嵌套目录或需要玩家挑选子目录/目标落点时，安装器可直接复用内置的 `archive_root_select` 弹窗，并借助 `metaInfo.archiveRoot` 与 `options.storedArchiveRoot` 实现重复启用静默复用：

```ts
import type { ArchiveRootUiRequestPayload, ArchiveRootUiResponsePayload } from 'heybox-mod-api'

let selection = options?.storedArchiveRoot as ArchiveRootUiResponsePayload | undefined
if (!selection) {
  const payload: ArchiveRootUiRequestPayload = {
    type: 'archive_root_select',
    modName: options?.mod?.name,
    files,
    suggestedPrefix: guessDataPrefix(files),
    targets: [
      { id: 'data', label: 'Data 目录', destPrefix: 'Data' },
      { id: 'gameRoot', label: '游戏根目录', destPrefix: '' },
    ],
    defaultTargetId: 'data',
    knownMarkers: { folders: ['meshes', 'textures', 'scripts'], extensions: ['.esp', '.esm', '.esl', '.ba2'] },
  }
  const resp = await context.api.util.ui.request(payload, { timeoutMs: 10 * 60_000 })
  if (!resp.confirmed) {
    throw Object.assign(new Error('用户取消目录根选择'), { code: 'ARCHIVE_ROOT_CANCELLED' })
  }
  selection = resp.payload as ArchiveRootUiResponsePayload
}
// 产出 copy 指令的同时持久化 selection，方便下次静默复用
return {
  instructions: [
    ...buildCopyInstructions(selection),
    { type: 'attribute', key: 'archiveRoot', value: selection },
  ],
}
```

在合集/批量安装等非交互流程中，`api.util.ui.request` 会直接以 `code: 'MOD_CONFIGURATION_REQUIRED'` 拒绝，安装器无需吞掉该错误，直接透传即可由基座提示用户单独配置。
