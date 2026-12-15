# 加载顺序（Load Order）

`context.registerLoadOrder(options)` 用于管理游戏级聚合加载顺序（如 Bethesda 插件列表 `plugins.txt`、Cyberpunk REDmod `modlist.txt`、pak 顺序等），面向全部已注册 Mod（含已禁用 Mod）。

## 新一代增强能力

| 字段 / 能力 | 位置 | 作用 |
| --- | --- | --- |
| `modTypes: ['*']` | `LoadOrderRegistration` | 通配符匹配全部 Mod（含无 `modType` 的直装 Direct Mod），建议配合 `isModRelevant(mod)` 按 `deployedPaths` / `metaInfo` 精确过滤 |
| `deployedPaths` | `LoadOrderModSnapshot` | 当前 Manifest 文件栈顶归属该 Mod 的游戏根相对路径（统一 `/`），便于把磁盘文件关联回来源 Mod（不下发 Web） |
| `allowExternalEntries` / `external` | `Registration` / `Entry` | 允许贡献无来源注册 Mod 的外部条目（`external: true, ownerModKey: ''`），如手动放入的插件或外部工具生成物 |
| `locked` | `LoadOrderEntry` | 锁定条目顺序位置，UI 与 SDK 保存校验均禁止移动或穿过锁定条目 |
| `allowToggleEnabled` / `savedEnabled` / `canToggle` | `Registration` / `Context` / `Entry` | 允许用户在排序弹窗内独立启停单条记录；持久化到 Manifest `enabledByEntryId` 并经 `context.savedEnabled` 读回。来源 Mod 未启用时强制 `enabled: false, canToggle: false` |
| `indexLabel` / `badges` / `warning` | `LoadOrderEntry` | 展示十六进制槽位（如 `00` / `FE 000`）、标签（`{ label, tone?, title? }`）与告警文案（如缺失主文件） |
| `actions` | `LoadOrderRegistration` | 在排序弹窗工具栏暴露扩展动作按钮（`{ id, label, actionName, args? }`），点击经 `callExtensionAction` 分派并刷新快照 |
| `deploymentStatus` | `LoadOrderContext` | 指示当前 provider 状态（`clean` / `dirty` / `deploying` / `failed`），失败待重试时可优先恢复 `savedOrder` 避免被磁盘旧顺序覆盖 |

## 联动机制

- **自动刷新展示元数据**：当开启 `allowToggleEnabled` 或条目包含展示元数据时，`serializeLoadOrder` 成功后 SDK 自动以 `reason: 'refresh'` 重建一次条目视图（不递增 `revision`），保证槽位编号与告警实时准确。
- **联动 FileMerge 重建**：`serializeLoadOrder` 完成后，若游戏注册了 `FileMerge`，SDK 会在同一 provider 串行队列内自动调用 `rebuildMergedFiles()`。
- **与外部工具互斥**：当游戏正在运行外部 Mod 工具（含 `afterRun` 阶段）时，保存排序会被 `MOD_TOOL_BUSY` 拒绝。
- **扩展内触发部署**：通过 `context.api.loadOrder.deploy(providerId)` 进入同一串行队列，不要绕过 SDK 并发调用官方部署工具。
- **`onDidDeploy`**：在持久化 `clean` 状态并广播事件之后执行，保持 best-effort 语义（抛错仅记日志，不回滚 VFS 或改变 `clean` 状态）。
