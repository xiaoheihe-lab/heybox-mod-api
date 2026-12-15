# Enable 启用时序

启用一个走适配器路线的本地 Mod 时，基座按以下顺序编排（运行中若存在活跃外部 Mod 工具则先被 `MOD_TOOL_BUSY` 拒绝）：

1. **读取文件清单与选择 ModType / Installer**：按 `priority` 降序调用 `test(files, gameId)`，命中第一个支持的 installer。
2. **执行 `install(files, stagingPath, options)`**：注入 `options.mod`、`sourcePathByFile`、`fomod`、`storedArchiveRoot`、`conflictStrategy` 等上下文，产出 `instructions[]`（用户取消交互配置时可抛出 `FOMOD_INSTALL_CANCELLED` / `ARCHIVE_ROOT_CANCELLED` / `MOD_INSTALL_CANCELLED`）。
3. **路由与安全检查**：将相对 `destination` 拼接到 `ModType.targetPathResolved`，对游戏目录外目标路径执行 `externalRoots` 与系统敏感路径安全守卫。
4. **Post-Installer 属性抽取**：按 `priority` 降序执行已注册的 `PostInstallerAttributeExtractor`。
5. **冲突预检与共存策略**：检查目标文件栈冲突（除非 `ignoreConflict`、`conflictStrategy` 共存策略或指令显式声明 `conflictPolicy: 'overwrite'`）；指定 `conflictStrategy: 'prefer_new' | 'prefer_existing'` 时会自动记录文件覆盖优先级并按规则共存落盘。
6. **执行 `beforeEnable` 托管钩子**（SDK 1.19+）：在写盘前执行，**任意回调抛错都会中止启用**。
7. **VFS 事务落盘与 FileMerge 聚合**：
   - 普通文件通过硬链接（非 NTFS 或 `EISDIR` 时自动回退为文件复制 `copy` 模式）落盘并备份首次覆盖的原始文件。
   - 命中 `registerFileMerge` 的目标文件由 SDK 隔离原始贡献并调用 `merge({ reason: 'enable', ... })`，以临时文件原子替换落盘。
   - 写入持久化 `attribute` 与 Manifest 状态栈。
8. **执行 `afterEnable` 托管钩子**：best-effort 语义（失败仅记录警告，不回滚已完成 VFS 变更），payload 携带 `appid`、`gameId`、`gamePath`、`modKey`、`modType`、`mod`。
9. **条件性 Steam 前置与 LoadOrder Reconcile**：若声明了条件性 `steamPrerequisites.isRequired`，刷新并推送 `mod-change` 快照；若涉及某个 `LoadOrderProvider`，在同一串行队列中自动 reconcile 并部署。
