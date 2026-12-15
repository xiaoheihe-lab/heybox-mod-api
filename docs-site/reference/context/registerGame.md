# registerGame

> 在 `main` 中**最先调用**：声明当前扩展负责哪款游戏、如何发现安装路径、以及可选的游戏外部受控目录、Steam 前置条件与本地 Mod 标记。

## 签名

```ts
registerGame(config: GameConfig): void
```

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `config` | [GameConfig](/reference/types/game#gameconfig) | 游戏基础描述；`id` 缺省时由加载流程注入当前 `appid` |

`GameConfig` 关键字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `number \| string \| 'default'` | Steam appid；default 扩展写 `'default'`，基座自动绑定到真实 `appid` |
| `queryPath` | `() => string \| undefined \| Promise<...>` | 动态解析游戏安装路径；返回 `undefined` 表示未安装。**不再接受静态 `gamePath`** |
| `externalRoots` | [ExternalInstallRootDeclaration[]](/reference/types/game#externalinstallrootdeclaration) | **SDK 1.19+**：显式声明位于游戏目录外的受控目录（如 `My Games\<Game>`、`LocalAppData\<Game>`） |
| `steamPrerequisites` | [SteamPrerequisiteRegistration[]](/reference/types/steam-prerequisite#steamprerequisiteregistration) | Steam 前置条件（官方工具 DLC）声明，支持条件性 `isRequired` |
| `localModFeatures` | [LocalModFeature[]](/reference/types/game#localmodfeature) | 本地 Mod 列表置顶与徽标标记；重复 `modId` 以后声明为准 |
| `[key: string]` | `unknown` | 可透传 `name` / `executable` / `setup` / `details` 等描述字段 |

## 示例

```ts
context.registerGame({
  id: 377160,
  queryPath: async () => (await context.api.util.GameStoreHelper.findByAppId(377160))?.gamePath,
  externalRoots: [
    { id: 'mygames', label: 'My Games / Fallout4', root: 'myGames', subPath: 'Fallout4' },
    { id: 'localappdata', label: 'LocalAppData / Fallout4', root: 'localAppData', subPath: 'Fallout4' },
  ],
  localModFeatures: [
    { modId: 100001, pinned: true, marked: true, mark: { type: 'prerequisite', label: '前置框架' } },
  ],
})
```

## 运行流程与约束

1. Worker 序列化 `config` 时会显式删除静态 `gamePath` 字段，并将 `queryPath` 及 `steamPrerequisites` 中的回调转为 callback ref 发往主线程。
2. 主线程建立 `GameContext`，按 `externalRoots` 解析本机实际目录并过滤非法或敏感路径（屏蔽 `Windows`、`Program Files`、用户根目录本身及凭据/浏览器目录）。
3. 当缓存的游戏路径失效或不再是目录时，基座会自动刷新商店并重新调用 `queryPath()`。
4. 扩展源码解析顺序由基座控制：`developer` > `remote` > 本地 `extensions/<appid>.cjs` > `extensions/default.cjs`。

## 相关类型

- [GameConfig](/reference/types/game#gameconfig) / [ExternalInstallRootDeclaration](/reference/types/game#externalinstallrootdeclaration) / [AllowedInstallRoot](/reference/types/game#allowedinstallroot)
- [SteamPrerequisiteRegistration](/reference/types/steam-prerequisite#steamprerequisiteregistration)
- [LocalModFeature](/reference/types/game#localmodfeature)
