# registerFileMerge

> **SDK 1.19+ 新增**：在现有 VFS 事务生命周期内按需聚合多个 Mod 共同修改的文本文件（如 INI / XML / JSON / CFG），自动隔离原始贡献与合并产物，支持原版与玩家基线保留。

## 签名

```ts
registerFileMerge(options: FileMergeRegistration): void
```

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `options` | [FileMergeRegistration](/reference/types/file-merge#filemergeregistration) | 包含 `id`、`test` 与 `merge` 回调 |

`FileMergeRegistration` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 合并器唯一标识（同游戏内不可重复，持久化写入 VFS 状态栈） |
| `test` | `(targetPath: string, gamePath: string) => boolean \| Promise<boolean>` | 判断目标路径是否由本合并器接管 |
| `merge` | `(context: FileMergeContext) => FileMergeResult \| Promise<FileMergeResult>` | 读取基线与所有 Mod 原始贡献并输出合并后文本 |

## 完整示例

```ts
import fs from 'node:fs/promises'
import path from 'node:path'

// 1. Installer 中对需要合并的目标文件显式声明 conflictPolicy: 'overwrite'
// { type: 'copy', source: 'settings.ini', destination: 'settings.ini', conflictPolicy: 'overwrite' }

// 2. 注册合并器
context.registerFileMerge({
  id: 'game-settings',
  test: (targetPath, gamePath) =>
    path.resolve(targetPath).toLowerCase() === path.resolve(gamePath, 'settings.ini').toLowerCase(),
  merge: async ({ baseFile, previousFile, liveFile, files, state, reason }) => {
    const baseText = baseFile ? await fs.readFile(baseFile, 'utf8') : ''
    const layers = await Promise.all(
      files.map(async (item) => ({
        modKey: item.modKey,
        metaInfo: item.metaInfo,
        text: await fs.readFile(item.path, 'utf8'),
      })),
    )
    const { merged, refreshedBase } = mergeIni(baseText, layers, previousFile, liveFile)
    return {
      data: merged,
      encoding: 'utf8',
      ...(refreshedBase !== undefined ? { baseData: refreshedBase } : {}),
      state: { reason, count: layers.length, prev: state },
    }
  },
})
```

## 运行机制

```mermaid
flowchart TD
    T1[Enable / Disable 任意层 / LoadOrder 排序后] --> TEST["registration.test(targetPath, gamePath)"]
    TEST -->|命中| PREP[SDK 组装 baseFile + previousFile + liveFile + 原始 files[]]
    PREP --> MERGE["registration.merge(context)"]
    MERGE --> ATOMIC[写入临时文件并原子 rename 替换 liveFile]
    ATOMIC --> LEDGER[Manifest 更新输出 hash 与不可变 sourceHash + state]
```

关键保障：

- **必须声明 `conflictPolicy: 'overwrite'`**：当前冲突预检使用同步计划，适配器须在要合并的指令上显式声明 `conflictPolicy: 'overwrite'`，不可泛化到普通文件。
- **输入永远是原始贡献**：SDK 在状态栈中分别保存 `sourceHash` 与输出 `hash`，`files[]` 永远指向 HashPool 中不可变的原始文件，**切勿原地改写**。
- **非栈顶禁用与排序重建**：禁用中间层 Mod 时自动移除该层贡献并重算；所有 Mod 禁用后自动恢复基线（含 `baseData` 保留的玩家修改）；`LoadOrder.serializeLoadOrder` 完成后自动在同一队列内以 `reason: 'reorder'` 重建。
- **缺失合并器保护**：已由合并器管理的目标文件在后续缺失对应合并器注册时，SDK 会拒绝覆盖或移除，避免静默降级为普通覆盖。

## 相关类型

- [FileMergeRegistration](/reference/types/file-merge#filemergeregistration)
- [FileMergeContext](/reference/types/file-merge#filemergecontext)
- [FileMergeResult](/reference/types/file-merge#filemergeresult)
