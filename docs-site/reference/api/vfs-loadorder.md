# vfs 与 loadOrder

> `api.vfs.runManagedDeploymentMutation` 与 `api.loadOrder.deploy` 分别对应「已部署文件的事务式迁移」和「加载顺序队列部署」。

## vfs.runManagedDeploymentMutation

```ts
runManagedDeploymentMutation<T = unknown>(
  options: ManagedDeploymentMutationOptions,
  callback: (mutation: ManagedDeploymentMutation) => T | Promise<T>,
): Promise<ManagedDeploymentMutationResult>
```

用于在快照上以事务方式修改当前已部署托管文件（例如规范化 RE Engine `.pak` 编号、接纳工具生成物为托管文件、批量补写元数据）：

```ts
const result = await context.api.vfs.runManagedDeploymentMutation(
  {
    modType: 're-pak',
    includeManagedCurrentHashes: true,
    includeGameFiles: { directories: ['natives'], extensions: ['.pak'] },
  },
  (mutation) => {
    for (const entry of mutation.entries) {
      mutation.moveDeployment({
        modKey: entry.modKey,
        from: entry.targetPath,
        to: normalizePakSlot(entry.targetPath),
        expectedHash: entry.expectedHash,
      })
    }
  },
)
```

回调中可用的变更收集方法：

| 方法 | 作用 |
| --- | --- |
| `mutation.moveDeployment({ modKey, from, to, expectedHash? })` | 移动已托管文件并同步更新状态栈 |
| `mutation.adoptDeployment({ modKey, from, to, expectedHash? })` | 将游戏目录内文件接纳为托管部署 |
| `mutation.setModMetadata({ modKey, patch })` | 批量更新注册 Mod 的元数据 |
| `mutation.warn(message, details?)` | 记录一条结构化警告，随结果返回 |

## loadOrder.deploy {#loadorder-deploy}

```ts
deploy(providerId: string): Promise<LoadOrderSnapshot>
```

将指定 `providerId` 的序列化与部署排入 `LoadOrderManager` 串行队列，避免与用户保存排序、生命周期 reconcile 或外部工具运行并发冲突：

- 适合在自定义扩展动作（[registerExtensionAction](/reference/context/registerExtensionAction)）或外部工具的 `beforeRun`（[registerModTool](/reference/context/registerModTool)）中调用。
- `serializeLoadOrder` 成功后，若游戏注册了 [registerFileMerge](/reference/context/registerFileMerge)，基座会在同一队列内自动触发合并文件重建。

## 三种机制如何选型

| 机制 | 面向范围 | 适用场景 |
| --- | --- | --- |
| `api.vfs.runManagedDeploymentMutation` | 当前已部署的托管文件 | 重命名/重编号已落盘文件、接纳外部文件 |
| [registerFileMerge](/reference/context/registerFileMerge) | 多 Mod 共享的同一文本文件 | 合并 INI / XML / JSON 并保留原版与玩家基线 |
| [registerLoadOrder](/reference/context/registerLoadOrder) + `api.loadOrder.deploy` | 全部已注册 Mod（含已禁用） | 游戏级排序、插件独立开关、写入 `plugins.txt` / `modlist.txt` |

## 相关类型

- [ManagedDeploymentMutation](/reference/types/vfs#manageddeploymentmutation) / [ManagedDeploymentMutationOptions](/reference/types/vfs#manageddeploymentmutationoptions)
- [LoadOrderSnapshot](/reference/types/load-order#loadordersnapshot)
