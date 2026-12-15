# GameConfig 游戏注册

`context.registerGame(config)` 是每个扩展必须最先调用的入口，用于建立该游戏的 `GameContext`。

## 关键字段

```ts
export interface GameConfig {
  id?: number | string | 'default'
  queryPath: () => string | undefined | Promise<string | undefined>
  steamPrerequisites?: SteamPrerequisiteRegistration[]
  localModFeatures?: LocalModFeature[]
  externalRoots?: ExternalInstallRootDeclaration[]
  [key: string]: unknown
}
```

- **`id`**：Steam AppID；default 兜底扩展传 `'default'`，基座会自动绑定到当前加载的真实 `appid`。
- **`queryPath`**：动态解析游戏安装路径的函数。**不再接受静态 `gamePath` 字段**（Worker 序列化时会显式删除 `gamePath`）。缓存路径失效时，基座会刷新商店并重新调用 `queryPath()`。
- **`steamPrerequisites`**：游戏级 Steam 官方工具/DLC 前置声明（支持条件性 `isRequired`）。
- **`localModFeatures`**：声明本地 Mod 列表的置顶（`pinned`）或徽标标记（`mark: { type, label }`），重复 `modId` 以后声明为准。
- **`externalRoots`**（SDK 1.19+）：显式声明位于游戏目录之外、属于本游戏的配置或存档目录。

## `externalRoots` 游戏外部受控目录

许多游戏（如 Bethesda 系列的 `My Games\Fallout4`、`LocalAppData\Skyrim Special Edition`，或 Paradox 系列的 `Documents\Paradox Interactive\...`）需要把配置或 Mod 写入用户文档/AppData 子目录。

```ts
context.registerGame({
  id: 489830,
  queryPath: async () => (await context.api.util.GameStoreHelper.findByAppId(489830))?.gamePath,
  externalRoots: [
    { id: 'mygames', label: 'My Games / Skyrim SE', root: 'myGames', subPath: 'Skyrim Special Edition' },
    { id: 'localappdata', label: 'LocalAppData / Skyrim SE', root: 'localAppData', subPath: 'Skyrim Special Edition' },
  ],
})
```

### 支持的根类型与逻辑前缀

| `root` | 持久化逻辑前缀 | 说明 |
| --- | --- | --- |
| `myGames` | `{myGames}/<subPath>` | 用户文档下的 `My Games` 目录（自动兼容 OneDrive / 注册表重定向） |
| `documents` | `{documents}/<subPath>` | 用户文档目录 |
| `savedGames` | `{savedGames}/<subPath>` | Windows `Saved Games` 目录 |
| `localAppData` | `{localAppData}/<subPath>` | `%LOCALAPPDATA%` |
| `appData` | `{appData}/<subPath>` | `%APPDATA%`（Roaming） |

### 安全约束

- `subPath` 必须是非空相对子路径，禁止 `..`、盘符或协议前缀；不允许直接将宽泛用户根目录（如 `{documents}`、`{localAppData}` 本身）作为安装落点。
- 系统敏感路径（`Windows`、`Program Files`、`ProgramData`、启动项、凭据目录、浏览器配置、`.ssh`/`.aws` 等）与符号链接越界写入会被 VFS 强制拒绝。
- 未在 `externalRoots` 中登记但落在合法用户子目录的写入当前会输出开发告警；新扩展应始终通过 `externalRoots` 显式声明。
