# 扩展运行时序与生命周期

理解小黑盒 Mod 管理器的运行时序，关键在于把握四条主线：**扩展加载与注册**、**多路线启用与文件合并**、**禁用/卸载回滚**，以及**加载顺序与外部工具协同**。

## 一、扩展加载与注册

```mermaid
sequenceDiagram
    autonumber
    participant Web as Mod 管理器 UI
    participant SDK as 基座（ExtensionManager）
    participant Worker as Extension Worker 沙箱
    participant Ext as 你的 main(context)

    Web->>SDK: setGameConfig(appid)
    SDK->>SDK: 按优先级加载源码<br/>developer > remote > local > default
    SDK->>Worker: 启动 Worker 并编译执行 CommonJS 产物
    Worker->>Ext: await main(context)
    Ext->>Worker: context.registerGame({ id, queryPath, externalRoots, ... })
    Worker->>SDK: contextCall: registerGame（删除静态 gamePath，保留 queryPath 引用）
    Ext->>Worker: registerModType / registerInstaller / registerFileMerge / registerLoadOrder / registerModTool ...
    Worker->>SDK: contextCall: 登记各类能力（函数保留在 Worker callbackStore）
    SDK->>SDK: 构建 GameContext，按需初始化 VFS 与 Steam 前置检查
```

关键点：

- `registerGame` **必须最先调用**，且不再接受静态 `gamePath`（序列化时会被显式删除），必须提供 `queryPath()`。
- 切换游戏会保留旧游戏的 `GameContext` 与 Worker，多游戏后台任务按各自 `appid` 隔离执行，互不污染。

## 二、多部署路线与启用（Enable）

从 SDK 1.19 起，Mod 文件支持三种部署路线：

| 路线 | 触发条件 | 是否调用适配器 Installer / Hook |
| --- | --- | --- |
| **直装路线**（`installationMethod = 1`） | 显式配置了 `installPath`（支持 `{myGames}/...` 等逻辑前缀） | **否**：直接按 `rawFileTree` 落盘，绕过 installer、ModType 与托管钩子 |
| **适配器路线**（`installationMethod = 2` 或无配置旧记录） | 默认托管 Mod | **是**：完整走下述适配器与 VFS 链路 |
| **手动路线**（`installationMethod = 3`） | 手动管理压缩包/目录 | **否**：由玩家自行管理 |

适配器路线启用时序如下（若当前存在运行中的外部 Mod 工具，请求会先被 `MOD_TOOL_BUSY` 拒绝）：

```mermaid
sequenceDiagram
    autonumber
    participant Web as Web 界面
    participant GC as GameContext
    participant Ext as Extension Worker
    participant VFS as GameVFS / FileMerge

    Web->>GC: enableLocalMod(modKey)
    GC->>Ext: 按 priority 降序调用 installer.test(files, gameId)
    Ext-->>GC: 第一个命中的 installer
    GC->>Ext: installer.install(files, stagingPath, options)
    Note right of GC: options 注入 mod({modKey,name,version})、<br/>sourcePathByFile、fomod 等
    Ext-->>GC: instructions[]（copy / generatefile / attribute）
    GC->>GC: ModType 路由 + externalRoots 外部路径安全守卫
    GC->>Ext: postInstallerAttributeExtractor(ctx)（按 priority 降序）
    GC->>GC: 冲突预检（conflictPolicy: 'overwrite' 或 ignoreConflict 可跳过）
    GC->>Ext: beforeEnable 托管钩子（抛错即中止启用！）
    GC->>VFS: 执行落盘（硬链接，必要时自动回退复制）
    opt 目标命中 registerFileMerge
        VFS->>Ext: merge({ reason: 'enable', baseFile, previousFile, liveFile, files, state })
        Ext-->>VFS: { data, encoding?, baseData?, state? }
        VFS->>VFS: 临时文件原子替换落盘并记录原始贡献
    end
    GC->>Ext: afterEnable 托管钩子（best-effort，不回滚 VFS）
    GC->>Ext: 条件性 Steam 前置刷新（mod-change）+ LoadOrder reconcile
    GC-->>Web: 完成
```

## 三、受管理部署钩子：`before*` vs `after*`

`registerManagedDeploymentHook` 支持 6 个阶段，前后置钩子的失败语义**截然不同**：

```mermaid
flowchart LR
    subgraph Pre["前置钩子（失败即中止操作）"]
        BE[beforeEnable]
        BD[beforeDisable]
        BU[beforeUninstall]
    end
    subgraph VFS["VFS 事务操作"]
        OP[写盘 / 回滚 / 注销]
    end
    subgraph Post["后置钩子（best-effort，仅记警告）"]
        AE[afterEnable]
        AD[afterDisable]
        AU[afterUninstall]
    end
    BE --> OP --> AE
    BD --> OP --> AD
    BU --> OP --> AU
```

- **`beforeEnable` / `beforeDisable` / `beforeUninstall`**（SDK 1.19+）：在 VFS 改动磁盘文件前执行，**任意回调抛错都会中止本次受管理操作**。适合在部署前保护外部工具状态或做关键前置校验。
- **`afterEnable` / `afterDisable` / `afterUninstall`**：在 VFS 完成后执行，保持 **best-effort** 语义（抛错仅打印警告日志，不回滚已完成的 VFS 文件操作）。
- 回调 `payload` 携带 `{ appid, gameId, gamePath, modKey, modType, mod }`（卸载时 `mod` 为卸载前捕获的快照）。

## 四、禁用与卸载（Disable / Uninstall）

```mermaid
flowchart LR
    D1[用户禁用 Mod] --> D2[检查无运行中工具] --> D3[beforeDisable] --> D4[VFS 状态栈回滚 / FileMerge 重算] --> D5[afterDisable] --> D6[条件性 Steam 前置 & LoadOrder Reconcile]
    U1[用户卸载 Mod] --> U2[若已启用先禁用] --> U3[beforeUninstall] --> U4[释放 HashPool & 注销记录] --> U5[afterUninstall] --> U6[条件性 Steam 前置 & LoadOrder Reconcile]
```

- **Disable 不再调用 installer**：完全按 enable 阶段留下的 `appliedFiles` 与文件状态栈精准恢复。
- **非栈顶 FileMerge 贡献也能正确移除**：即使某 Mod 不是合并文件的最后一层，禁用时 SDK 也会移除其原始贡献，并用剩余贡献重新调用 `merge({ reason: 'disable' })`；全部 Mod 移除后恢复 `baseFile`（保留之前通过 `baseData` 吸收的玩家手工改动）。

## 五、加载顺序与外部工具联动

```mermaid
sequenceDiagram
    autonumber
    participant Web as Web 界面
    participant LO as LoadOrderManager
    participant Ext as Extension Worker
    participant FM as FileMergeLifecycle

    Web->>LO: setLoadOrder(providerId, revision, orderedEntryIds, enabledByEntryId?)
    LO->>LO: 校验无运行中外部工具（MOD_TOOL_BUSY）
    LO->>Ext: deserializeLoadOrder(context) 重建最新库存条目
    LO->>LO: 校验 revision、ID 完整、locked 未移动、enabledByEntryId 合法
    LO->>Ext: validate(previous, current, context)
    LO->>LO: 原子持久化 desired order & enabledByEntryId
    LO->>Ext: serializeLoadOrder(entries, context)
    opt 已注册 FileMerge
        LO->>FM: 同一串行队列内 rebuildMergedFiles()（reason: 'reorder'）
    end
    LO->>LO: 持久化 clean 状态并广播事件
    opt 开启 allowToggleEnabled 或含展示元数据
        LO->>Ext: deserializeLoadOrder({ reason: 'refresh' }) 刷新槽位/告警（不增 revision）
    end
    LO->>Ext: onDidDeploy(entries, context)（best-effort）
```

::: warning 外部工具运行期间的互斥保护
当用户通过 `runExtensionTool` 启动任意已注册外部工具时：
1. SDK 先排队等待当前在途的 Mod / LoadOrder 修改完成；
2. 执行 `beforeRun` 并以 `shell: false` 拉起进程；
3. 在进程运行及 `afterRun` 结束前，SDK 锁定游戏修改入口（启用/禁用/卸载/重配置/保存排序均报 `MOD_TOOL_BUSY`），并持有 Worker 引用计数阻止热重载打断结果回调。
:::
