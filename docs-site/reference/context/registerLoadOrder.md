# registerLoadOrder

> 为指定游戏注册加载顺序（Load Order）provider：把全部已注册 Mod 清单反序列化为游戏领域条目，校验并持久化用户调整后的顺序（及可选单条启停），再序列化写回游戏配置文件或调用官方部署工具。

## 签名

```ts
registerLoadOrder(options: LoadOrderRegistration): void
```

## `LoadOrderRegistration` 关键字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | provider 唯一标识（同游戏可注册多个 provider，如 `redmod` + `archive`） |
| `gameId` | `number \| string` | 归属游戏 ID |
| `title` | `string` | 排序弹窗中展示的列表标题 |
| `usageInstructions` | `string \| string[]` | 排序说明文案 |
| `modTypes` | `string[]` | 触发自动 reconcile 的 `modType` 列表；包含通配符 `'*'` 时可覆盖无 `modType` 的直装（Direct）Mod（建议配合 `isModRelevant` 精确过滤） |
| `allowExternalEntries` | `boolean` | **SDK 1.19+**：是否允许返回无来源注册 Mod 的外部条目（`external: true, ownerModKey: ''`） |
| `allowToggleEnabled` | `boolean` | **SDK 1.19+**：是否允许用户在排序弹窗独立启停单个条目（持久化到 `enabledByEntryId` 并经 `context.savedEnabled` 读回） |
| `actions` | [LoadOrderProviderAction[]](/reference/types/load-order#loadorderprovideraction) | **SDK 1.19+**：排序弹窗工具栏扩展动作按钮，点击经 `callExtensionAction` 分派并刷新快照 |
| `isModRelevant` | `(mod) => boolean \| Promise<boolean>` | 可选精确相关性过滤（生命周期比对同时评估变更前/后快照） |
| `deserializeLoadOrder` | `(context: LoadOrderContext) => LoadOrderEntry[] \| Promise<...>` | 从库存与磁盘反序列化条目（可使用 `mods[].deployedPaths`、`savedOrder`、`savedEnabled`、`deploymentStatus`） |
| `validate` | `(previous, current, context) => void \| Promise<void>` | 游戏领域校验（通用 ID 完整、revision 与 `locked` 不可移动已由 SDK 校验） |
| `serializeLoadOrder` | `(entries, context) => void \| Promise<void>` | 写回游戏配置或调用部署工具；成功后 SDK 自动重建已注册的 `FileMerge` 文件 |
| `onDidDeploy` | `(entries, context) => void \| Promise<void>` | 部署成功并持久化 `clean` 后的 best-effort 回调（抛错仅记日志，不回滚） |

## 增强条目展示字段（SDK 1.19+）

`LoadOrderEntry` 现支持丰富的插件/排序元信息：

- `external?: boolean`：标记手动安装或工具生成的外部条目（需 `allowExternalEntries: true` 且 `ownerModKey: ''`）。
- `locked?: boolean`：锁定条目位置，UI 与 SDK 保存校验均禁止移动或穿过锁定条目。
- `indexLabel?: string`：格式化槽位编号（如 `'00'`、`'FE 000'`）。
- `badges?: LoadOrderEntryBadge[]`：标签徽标（`{ label, tone?: 'neutral' | 'info' | 'warning' | 'danger' | 'success', title? }`）。
- `warning?: string`：告警提示（如缺失主文件、不兼容表单版本）。
- `canToggle?: boolean`：在 `allowToggleEnabled: true` 时控制单条是否允许切换开关（来源 Mod 未启用或条目已锁定时，SDK 强制 `enabled: false, canToggle: false`）。

## 运行流程与联动

```mermaid
sequenceDiagram
    autonumber
    participant Ext as Extension Worker
    participant SDK as LoadOrderManager
    participant FM as FileMergeLifecycle

    Ext->>SDK: registerLoadOrder(registration)
    SDK->>Ext: deserializeLoadOrder(context)
    Ext-->>SDK: entries[]
    Note over SDK: 用户在弹窗调整顺序/开关，提交 orderedEntryIds + enabledByEntryId? + revision
    SDK->>Ext: validate(previous, current, context)
    SDK->>Ext: serializeLoadOrder(entries, context)
    opt 已注册 FileMerge
        SDK->>FM: 同一串行队列内自动 rebuildMergedFiles()
    end
    opt 开启 allowToggleEnabled 或条目含展示元数据
        SDK->>Ext: deserializeLoadOrder({ reason: 'refresh' }) 刷新槽位与告警（不增 revision）
    end
    SDK->>Ext: onDidDeploy(entries, context)
```

要点：

- 扩展内部需要主动触发部署时，必须调用 [api.loadOrder.deploy(providerId)](/reference/api/vfs-loadorder#loadorder-deploy) 进入同一串行队列。
- 运行中的外部 Mod 工具会阻塞保存排序（`MOD_TOOL_BUSY`）。
- `entry.data` 为扩展私有字段（须 JSON 可序列化），绝不下发给 Web。

## 相关类型

- [LoadOrderRegistration](/reference/types/load-order#loadorderregistration) / [LoadOrderContext](/reference/types/load-order#loadordercontext)
- [LoadOrderEntry](/reference/types/load-order#loadorderentry) / [LoadOrderSnapshot](/reference/types/load-order#loadordersnapshot)
