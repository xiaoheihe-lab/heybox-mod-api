# registerInstaller

> 注册与指定 `modType` 绑定的安装器：在适配器部署路线的 enable 阶段，把压缩包文件清单转换为声明式安装指令（`instructions`）。

## 签名

```ts
registerInstaller(
  typeId: string,
  priority: number,
  test: InstallerTest,
  install: InstallerInstall,
): void
```

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `typeId` | `string` | 关联的 `modType` ID（对应 `registerModType` 的 `typeId`） |
| `priority` | `number` | 优先级，**数值越大越优先** |
| `test` | [InstallerTest](/reference/types/installer#installertest) | `(files, gameId) => boolean \| { supported: boolean }`（支持异步） |
| `install` | [InstallerInstall](/reference/types/installer#installerinstall) | `(files, destinationPath?, options?) => { instructions }`（支持异步） |

## `options`（`DeploymentOptions`）

| 字段 | 说明 |
| --- | --- |
| `mod` | 基座注入的 `{ modKey, name, version }`（不可被 Web 覆盖；不要从随机 `destinationPath` 猜名称） |
| `sourcePathByFile` | 压缩包内相对路径 → HashPool 物理路径映射（只读） |
| `fomod` | FOMOD 部署上下文 `{ mode?: 'auto' \| 'reconfigure' \| 'reuse', storedState? }` |
| `storedArchiveRoot` | **v1.25 新增**：基座从 `metaInfo.archiveRoot` 注入的已持久化交互式目录根选择，用于重复启用时静默复用 |
| `conflictStrategy` | **v1.25 新增**：文件覆盖共存策略 `'prefer_new' \| 'prefer_existing'`（记录文件级/Mod 级优先级并共存落盘） |
| `ignoreConflict` | Web 侧「忽略冲突并继续」标记 |
| `defaultPathBySource` | 仅 default 扩展使用的默认落点映射 |

## 指令类型与策略

`install` 返回 `{ instructions: InstallInstruction[] }`，支持三类指令：

- **`copy`**：`{ type: 'copy', source, destination, verification?, conflictPolicy? }`
- **`generatefile`**：`{ type: 'generatefile', destination, data?, source?, verification?, conflictPolicy? }`
- **`attribute`**：`{ type: 'attribute', key, value }`（持久化写入当前 Mod 元数据）

::: warning FileMerge 专用策略
若某个目标文件将由 [registerFileMerge](/reference/context/registerFileMerge) 聚合，必须在对应 `copy` / `generatefile` 指令上显式设置 `conflictPolicy: 'overwrite'`；切勿将 `overwrite` 泛化到普通非合并文件。
:::

## 交互取消与非交互守卫

- 当用户在 `install` 期间主动取消 FOMOD 或目录根选择弹窗时，可抛出带 `code: 'FOMOD_INSTALL_CANCELLED'`、`code: 'ARCHIVE_ROOT_CANCELLED'` 或 `code: 'MOD_INSTALL_CANCELLED'` 的错误，基座将其视为用户中止（`Abandoned`）而非安装故障。
- 在合集/批量安装等非交互流程中，`api.util.ui.request` 与 `api.util.fomod.requestStep` 会以 `code: 'MOD_CONFIGURATION_REQUIRED'` 拒绝，安装器应直接向上透传。

## 目标路径与外部目录守卫

- 相对 `destination` 会拼接到对应 `ModType` 的 `targetPathResolved` 下。
- 绝对 `destination` 原样交给 VFS，但必须落在 `gamePath` 或合法外部用户子目录内（强烈建议在 [registerGame](/reference/context/registerGame) 中通过 `externalRoots` 显式声明）。
- 直装路线（`installationMethod = 1`）与手动路线（`installationMethod = 3`）不会调用 `registerInstaller`。

## 相关类型

- [InstallerTest](/reference/types/installer#installertest) / [InstallerInstall](/reference/types/installer#installerinstall)
- [InstallInstruction](/reference/types/installer#installinstruction) / [DeploymentOptions](/reference/types/installer#deploymentoptions)
