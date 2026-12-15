# registerManagedDeploymentHook

> 注册托管部署生命周期钩子：在受管理 Mod 启用、禁用、卸载的前置或后置节点触发。

## 签名

```ts
registerManagedDeploymentHook(
  phase: ManagedDeploymentHookPhase,
  options: { modType?: string },
  callback: (payload: ManagedDeploymentHookPayload) => unknown | Promise<unknown>,
): void
```

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `phase` | [ManagedDeploymentHookPhase](/reference/types/vfs#manageddeploymenthookphase) | `'beforeEnable' \| 'beforeDisable' \| 'beforeUninstall' \| 'afterEnable' \| 'afterDisable' \| 'afterUninstall'` |
| `options` | `{ modType?: string }` | 可选；传入 `modType` 时仅匹配对应 ModType，省略则匹配全部受管理 Mod |
| `callback` | `(payload: ManagedDeploymentHookPayload) => unknown \| Promise<unknown>` | 回调接收 `{ appid, gameId, gamePath, modKey, modType, mod }` |

## 前置与后置钩子的行为差异

```mermaid
flowchart LR
    BE[beforeEnable / beforeDisable / beforeUninstall] -->|"失败即中止操作"| VFS[VFS 写盘 / 回滚 / 注销]
    VFS --> AE[afterEnable / afterDisable / afterUninstall]
    AE -.->|"best-effort：失败仅记警告，不回滚 VFS"| DONE[继续后续 LoadOrder Reconcile]
```

| 阶段组 | 执行时机 | 抛错后果 | 典型用途 |
| --- | --- | --- | --- |
| `beforeEnable` / `beforeDisable` / `beforeUninstall`（**SDK 1.19+**） | VFS 修改磁盘文件**之前** | **中止本次受管理操作** | 保护外部工具配置、在落盘前做快照或前置校验 |
| `afterEnable` / `afterDisable` / `afterUninstall` | VFS 完成落盘/回滚/注销**之后** | **best-effort**：记录警告，不回滚 VFS | 恢复工具配置、刷新派生缓存或入口文件 |

::: warning 不要用托管钩子模拟文件合并
- 直装路线（`installationMethod = 1`）、手动路线与紧急强制清理**不触发**托管部署钩子；
- 多 Mod 共享修改同一文本文件请使用具备完整事务回滚与基线保留的 [registerFileMerge](/reference/context/registerFileMerge)，不要在 `afterEnable` 中手工拼接文件。
:::

## 相关类型

- [ManagedDeploymentHookPhase](/reference/types/vfs#manageddeploymenthookphase)
- [ManagedDeploymentHookPayload](/reference/types/vfs#manageddeploymenthookpayload)
