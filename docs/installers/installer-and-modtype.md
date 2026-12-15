# ModType 与 Installer

## 多部署路线与适配器的角色

Mod 管理器支持三种 Mod File 部署路线：

1. **直装路线（`installationMethod = 1`）**：按 `installPath` 直接从归档文件树生成 `copy` 指令（支持 `{myGames}/...` 等受控逻辑前缀），**绕过** installer、ModType 与托管部署钩子。
2. **适配器路线（`installationMethod = 2` 或历史无 deployment 字段记录）**：走扩展注册的 `ModType` → `Installer` → `PostInstallerAttributeExtractor` → `FileMerge` / VFS → `ManagedDeploymentHook` 完整链路。
3. **手动路线（`installationMethod = 3`）**：由玩家手动管理压缩包或目录，不走适配器安装。

## `registerModType`

推荐 Vortex 六参重载：

```ts
context.registerModType(
  'example-data',
  25, // priority 越大越优先
  (gameId) => Number(gameId) === 377160,
  (game) => context.api.util.pathPattern(game, '{gamePath}/Data'),
  (files) => files.some((f) => f.endsWith('.esp')),
  { name: 'Data 插件' },
)
```

- 注册阶段 Worker 会以 `{ gamePath: '{gamePath}' }` 调用 `getTargetPath` 生成模板；基座解析到真实路径后把 `{gamePath}` 替换写入 `targetPathResolved`。
- Installer 产出的相对 `destination` 会拼到 `targetPathResolved` 之下；绝对路径会原样交给 VFS（须落在 `gamePath` 或合法外部用户目录内，建议通过 `registerGame({ externalRoots })` 显式声明）。

## `registerInstaller`

```ts
context.registerInstaller(
  'example-data',
  20, // priority 越大越优先
  (files, gameId) => files.some((f) => f.endsWith('.esp')),
  (files, destinationPath, options) => {
    const modKey = options?.mod?.modKey
    return {
      instructions: [
        { type: 'copy', source: 'MyMod.esp', destination: 'MyMod.esp' },
        { type: 'generatefile', destination: 'config.ini', data: '[General]\nEnabled=1\n', conflictPolicy: 'overwrite' },
        { type: 'attribute', key: 'pluginFiles', value: ['MyMod.esp'] },
      ],
    }
  },
)
```

### `DeploymentOptions` 关键字段

- `mod`：由基座注入 `{ modKey, name, version }`，不可被 Web 覆盖；不要从随机 `destinationPath`（staging 路径）猜测 Mod 名称或版本。
- `defaultPathBySource`：default 扩展专用，压缩包源路径到默认相对路径的映射。
- `ignoreConflict`：Web 侧「忽略冲突并继续」标记。
- `conflictStrategy`：冲突共存策略（`'prefer_new' | 'prefer_existing'`）；前者由新模组覆盖胜出并记录优先级，后者保留旧模组文件并记录优先级共存。
- `sourcePathByFile`：归档相对路径到 HashPool 物理路径的映射。
- `fomod`：`{ mode?: 'auto' | 'reconfigure' | 'reuse', storedState?: FomodStoredState }`。
- `storedArchiveRoot`：SDK 注入的已持久化交互式目录根选择（来自 `metaInfo.archiveRoot`，安装器可通过 `{ type: 'attribute', key: 'archiveRoot', value }` 写入），重复启用时可静默复用而无需再次弹窗。

### 交互式目录根选择与取消错误码

- 若压缩包结构不规范，安装器可调用 `context.api.util.ui.request({ type: 'archive_root_select', files, suggestedPrefix, targets, knownMarkers })` 唤起内置归档树选根与文件多选弹窗。
- 用户取消交互式安装时，安装器应抛出带 `code: 'ARCHIVE_ROOT_CANCELLED'`、`code: 'FOMOD_INSTALL_CANCELLED'` 或 `code: 'MOD_INSTALL_CANCELLED'` 的错误，基座会将其识别为 `Abandoned` 而非异常报错。
- 在批量/合集等非交互流程中，调用 `api.util.ui.request` 或 `api.util.fomod.requestStep` 会直接以 `code: 'MOD_CONFIGURATION_REQUIRED'` 拒绝，提示用户单独配置。

### 指令校验与冲突策略

- `verification`：默认 `'hash'` 严格内容哈希校验；可变文件可使用 `'exists'`。
- `conflictPolicy`：默认 `'prompt'` 走栈冲突预检；**由 `registerFileMerge` 接管的共享文本文件必须显式声明 `conflictPolicy: 'overwrite'`**，且勿将该策略泛化到普通文件。
