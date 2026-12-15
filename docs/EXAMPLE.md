# 完整扩展示例（SDK 1.19+）

下面示例演示一款 Bethesda 风格游戏的扩展如何组合使用 `registerGame`（含 `externalRoots`）、`registerModType`、`registerInstaller`、`registerFileMerge`、`registerLoadOrder`（独立启停 / 槽位 / 锁定 / 工具栏动作）与 `registerModTool` / `registerRequiredModTools`。

> 打包要求：适配器产物须打包为 **CommonJS（`.cjs` / `.js`）**，仅 `require` Worker 允许的 Node 内置模块，内部业务依赖应打入单文件产物。

```ts
import fs from 'node:fs/promises'
import path from 'node:path'
import type { IExtensionContext, LoadOrderEntry } from 'heybox-mod-api'

const GAME_ID = 377160 // 示例：Fallout 4
const MOD_TYPE_DATA = 'fallout4-data'
const PLUGIN_EXT_RE = /\.(esm|esp|esl)$/i
const BASE_PLUGINS = new Set(['fallout4.esm', 'dlcrobot.esm'])

export default function main(context: IExtensionContext) {
  const { api } = context

  // 1. 注册游戏与外部受控目录（如 My Games / LocalAppData）
  context.registerGame({
    id: GAME_ID,
    queryPath: async () => (await api.util.GameStoreHelper.findByAppId(GAME_ID))?.gamePath,
    externalRoots: [
      { id: 'mygames', label: '文档 / My Games / Fallout4', root: 'myGames', subPath: 'Fallout4' },
      { id: 'localappdata', label: 'LocalAppData / Fallout4', root: 'localAppData', subPath: 'Fallout4' },
    ],
    localModFeatures: [
      {
        modId: 100001,
        pinned: true,
        marked: true,
        mark: { type: 'prerequisite', label: '前置脚本扩展' },
      },
    ],
  })

  // 2. 注册 ModType 与 Installer
  context.registerModType(
    MOD_TYPE_DATA,
    25,
    (gameId) => Number(gameId) === GAME_ID,
    (game) => api.util.pathPattern(game, '{gamePath}/Data'),
    (files) => files.some((file) => PLUGIN_EXT_RE.test(file)),
    { name: 'Data 插件模组' },
  )

  context.registerInstaller(
    MOD_TYPE_DATA,
    20,
    (files) => files.some((file) => PLUGIN_EXT_RE.test(file) || file.toLowerCase().endsWith('.ini')),
    (files, _destinationPath, options) => {
      api.util.console.log('安装插件模组', options?.mod?.modKey, files.length)
      return {
        instructions: files
          .filter((file) => !file.endsWith('/'))
          .map((file) => {
            const normalized = file.replace(/^data[\\/]/i, '')
            const isSharedIni = normalized.toLowerCase() === 'custom-settings.ini'
            return {
              type: 'copy' as const,
              source: file,
              destination: normalized,
              // 交由 registerFileMerge 合并的目标文件须显式声明 conflictPolicy: 'overwrite'
              ...(isSharedIni ? { conflictPolicy: 'overwrite' as const } : {}),
            }
          }),
      }
    },
  )

  // 3. 注册文本文件聚合器（多 Mod 合并同一 INI，且自动保留玩家原版基线）
  context.registerFileMerge({
    id: 'custom-ini-merge',
    test: (targetPath) => targetPath.replace(/\\/g, '/').toLowerCase().endsWith('/custom-settings.ini'),
    merge: async ({ baseFile, files }) => {
      const chunks: string[] = []
      if (baseFile) chunks.push(await fs.readFile(baseFile, 'utf8'))
      for (const item of files) {
        chunks.push(`; --- ${item.modKey} ---\n${await fs.readFile(item.path, 'utf8')}`)
      }
      return { data: chunks.join('\n').trim() + '\n', encoding: 'utf8' }
    },
  })

  // 4. 注册可独立启停的插件加载顺序 Provider
  context.registerLoadOrder({
    id: 'plugins',
    gameId: GAME_ID,
    title: '插件排序 (Plugins.txt)',
    usageInstructions: ['越靠后越晚加载（覆盖靠前的同名记录）', '官方主文件已锁定位置'],
    modTypes: [MOD_TYPE_DATA],
    allowExternalEntries: true,
    allowToggleEnabled: true,
    actions: [
      { id: 'auto-sort', label: '恢复默认顺序', actionName: 'resetPluginOrder' },
    ],
    async deserializeLoadOrder({ mods, savedOrder, savedEnabled }) {
      const entries: LoadOrderEntry[] = []
      for (const mod of mods) {
        for (const rel of mod.deployedPaths ?? []) {
          if (!PLUGIN_EXT_RE.test(rel)) continue
          const fileName = path.basename(rel)
          const id = fileName.toLowerCase()
          const isMaster = id.endsWith('.esm') || BASE_PLUGINS.has(id)
          const enabled = mod.enabled ? (savedEnabled?.[id] ?? true) : false
          entries.push({
            id,
            ownerModKey: mod.modKey,
            name: fileName,
            enabled,
            locked: BASE_PLUGINS.has(id),
            canToggle: mod.enabled && !BASE_PLUGINS.has(id),
            badges: [
              isMaster
                ? { label: 'ESM', tone: 'info', title: '主文件' }
                : { label: 'ESP', tone: 'neutral' },
            ],
          })
        }
      }
      const orderIndex = new Map(savedOrder.map((id, idx) => [id, idx]))
      entries.sort((a, b) => (orderIndex.get(a.id) ?? 9999) - (orderIndex.get(b.id) ?? 9999))
      let slot = 0
      return entries.map((entry) => ({
        ...entry,
        indexLabel: entry.enabled ? (slot++).toString(16).toUpperCase().padStart(2, '0') : '--',
      }))
    },
    async serializeLoadOrder(entries, { gamePath }) {
      const lines = entries.map((entry) => `${entry.enabled ? '*' : ''}${entry.name}`)
      await fs.writeFile(path.join(gamePath, 'Data', 'plugins.generated.txt'), lines.join('\r\n') + '\r\n', 'utf8')
    },
  })

  // 5. 注册供工具栏调用的扩展动作
  context.registerExtensionAction(GAME_ID, 'resetPluginOrder', async () => {
    return api.loadOrder.deploy('plugins')
  })

  // 6. 注册外部 Mod 工具与必需前置声明
  context.registerModTool({
    id: 'f4se-loader',
    title: 'F4SE 脚本扩展启动器',
    package: {
      source: { kind: 'heybox', modId: 100001 },
      installDir: 'Tools/F4SE',
      probeFiles: ['f4se_loader.exe'],
      preserveFiles: ['f4se.ini'],
    },
    executable: async ({ gamePath }) => ({
      path: path.join(gamePath, 'Tools', 'F4SE', 'f4se_loader.exe'),
      cwd: gamePath,
    }),
    status: async ({ gamePath }) => {
      const exePath = path.join(gamePath, 'Tools', 'F4SE', 'f4se_loader.exe')
      const installed = await fs.stat(exePath).then((s) => s.isFile()).catch(() => false)
      return { installed, message: installed ? '已就绪' : '请先安装 F4SE' }
    },
  })

  context.registerRequiredModTools(['f4se-loader'])
}
```
