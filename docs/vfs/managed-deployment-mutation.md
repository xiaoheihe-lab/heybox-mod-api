# 托管部署 Mutation

`context.api.vfs.runManagedDeploymentMutation(options, callback)` 用于在快照上以事务方式调整当前已部署文件的路径、接纳外部文件或批量更新 Mod 元数据：

```ts
const result = await context.api.vfs.runManagedDeploymentMutation(
  {
    modType: 'example-pak',
    includeManagedCurrentHashes: true,
    includeGameFiles: { directories: ['Mods'], extensions: ['.pak'] },
  },
  (mutation) => {
    for (const entry of mutation.entries) {
      // mutation.moveDeployment({ modKey, from, to, expectedHash })
      // mutation.adoptDeployment({ modKey, from, to, expectedHash })
      // mutation.setModMetadata({ modKey, patch })
      // mutation.warn('说明', { detail: ... })
    }
  },
)
```

## 与 FileMerge / LoadOrder 的边界

- **ManagedDeploymentMutation**：面向**当前已部署的托管文件**，用于重命名、路径规范化（如 RE Engine pak 编号规范化）或接纳外部文件。
- **FileMerge**（`registerFileMerge`）：面向**多个 Mod 共同修改同一共享文本文件**（INI / XML / JSON），需要基线保留与增删重算。不要用 `registerManagedDeploymentHook` 逐文件手工模拟文件合并。
- **LoadOrder**（`registerLoadOrder`）：面向**全部已注册 Mod（含未启用/禁用）**的游戏级顺序编排、持久化与部署。
