# Disable 与 Uninstall 时序

## 禁用（Disable）

禁用**不会再次调用 installer**，而是依据 enable 阶段在 Manifest 中记录的 `appliedFiles` 与文件状态栈精确回滚（若当前有运行中的外部 Mod 工具会被 `MOD_TOOL_BUSY` 拒绝）：

1. **执行 `beforeDisable` 托管钩子**（SDK 1.19+）：在 VFS 回滚文件前执行，抛错中止禁用。
2. **VFS 回滚与 FileMerge 重算**：
   - 普通文件从状态栈移除该 Mod 层；若其位于栈顶则恢复下一层 Mod 文件或原版备份，无剩余层时删除该文件并清理空目录。
   - 命中 `registerFileMerge` 的目标文件（即使该 Mod 不在栈顶！）会移除其原始贡献，并用剩余贡献重新调用 `merge({ reason: 'disable', ... })` 原子覆写；当全部 Mod 贡献移除后恢复原版基线（含之前通过 `baseData` 保存的玩家修改）。
3. **执行 `afterDisable` 托管钩子**：best-effort 语义，不回滚 VFS。
4. **条件性 Steam 前置刷新与 LoadOrder Reconcile**：禁用条目在 LoadOrder 中保留位置，`enabled` 同步为 `false`。

## 卸载（Uninstall）

卸载先执行禁用（若当前仍处于启用状态），再注销该 Mod 的 VFS 注册记录与 HashPool 引用计数：

1. **执行 `beforeUninstall` 托管钩子**（SDK 1.19+）：受管理卸载前执行，抛错中止卸载。
2. **释放资产与 Manifest 注销**。
3. **执行 `afterUninstall` 托管钩子**：best-effort 语义，`payload.mod` 提供卸载前捕获的快照。
4. **条件性 Steam 前置刷新与 LoadOrder Reconcile**：从加载顺序中移除已卸载 Mod 对应的条目。

> 注：直装路线（`installationMethod = 1`）、手动路线（`installationMethod = 3`）及紧急强制清理不触发受管理部署钩子。
