# 文本文件合并（File Merge，SDK 1.19+）

`context.registerFileMerge` 允许游戏适配器按需接入文本文件聚合（如 INI、XML、JSON、CFG 等），在不破坏 VFS 备份、回滚与状态栈的前提下，让多个 Mod 安全地共同修改同一个目标文件。

## 注册示例

```ts
import fs from 'node:fs/promises'
import path from 'node:path'

context.registerFileMerge({
  id: 'game-settings-ini',
  test: (targetPath, gamePath) =>
    path.resolve(targetPath).toLowerCase() === path.resolve(gamePath, 'settings.ini').toLowerCase(),
  merge: async ({ baseFile, previousFile, liveFile, files, state, reason }) => {
    // 1. 读取 baseFile（首次接管时备份的原版文件）与 files[].path（各 Mod 的不可变原始贡献）
    // 2. 如需保留玩家在两次部署之间手工改过的设置，可对比 previousFile 与 liveFile，并通过 baseData 刷新基线
    // 3. 切勿原地修改 baseFile / previousFile / files[].path（均位于 HashPool）
    const mergedText = await buildMergedIni(baseFile, files)
    return {
      data: mergedText,
      encoding: 'utf8', // 或 'utf16le'
      baseData: undefined,
      state: { lastReason: reason },
    }
  },
})
```

## 核心机制与约束

- **必须声明 `conflictPolicy: 'overwrite'`**：当前冲突预检使用同步文件计划，适配器必须在要合并的 `copy` / `generatefile` 指令上显式声明 `conflictPolicy: 'overwrite'`，告知预检该文件的冲突由合并器处理；**不要**将该策略泛化到普通非合并文件。
- **触发时机**：`enable`、`disable`（包括移除非栈顶贡献）以及 `LoadOrder.serializeLoadOrder` 完成后的 `reorder` 重建。
- **原始贡献与产物分离**：SDK 在状态栈中分别记录各 Mod 的不可变 `sourceHash` 与当前合并输出 `hash`，下一轮合并传入的 `files[]` 永远是原始贡献，绝不会把上一轮合并结果误当作输入。
- **原子落盘与原版回滚**：通过临时文件 + `rename` 原子替换 `liveFile`；首次接管自动备份原版文件为 `baseFile`；最后一个 Mod 禁用后自动恢复基线（若曾通过 `baseData` 刷新过基线则保留玩家修改）。
- **跨重启持久化**：输入引用与 `state` 随 Manifest 落盘并在进程重启后恢复。已标记由某合并器管理的文件若在后续缺失对应合并器注册，SDK 会拒绝降级成普通覆盖或移除。
- **校验策略**：合并输出是可变聚合产物，Manifest 以 `'exists'` 做存在性诊断，而原始贡献仍受 HashPool 哈希保护。
