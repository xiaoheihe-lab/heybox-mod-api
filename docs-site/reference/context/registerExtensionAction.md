# registerExtensionAction

> 注册一个可供 Web 侧（经 `callExtensionAction`）或 [LoadOrder 工具栏按钮](/reference/context/registerLoadOrder) 按名称调用的扩展自定义动作。

## 签名

```ts
registerExtensionAction(
  gameId: number | string,
  actionName: string,
  callback: (...args: unknown[]) => unknown,
): void
```

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `gameId` | `number \| string` | 归属游戏 ID |
| `actionName` | `string` | 动作名称（同游戏内唯一） |
| `callback` | `(...args: unknown[]) => unknown` | 动作执行回调，支持返回 `Promise`（返回值经结构化序列化回传调用方） |

## 典型用法：配合 LoadOrder 工具栏

```ts
context.registerLoadOrder({
  id: 'plugins',
  gameId: 377160,
  title: '插件顺序',
  modTypes: ['fallout4-data'],
  actions: [
    { id: 'auto-sort', label: '自动依赖排序', actionName: 'sortPluginsByMasters' },
  ],
  deserializeLoadOrder,
  serializeLoadOrder,
})

context.registerExtensionAction(377160, 'sortPluginsByMasters', async () => {
  await sortAndPersistPlugins()
  return context.api.loadOrder.deploy('plugins')
})
```

## 基座内置保留动作名

以下动作名由 `GameContext` 自动挂载给共享工具箱与前置引导，扩展**不应**手动覆盖：

- `getExtensionTools`
- `runExtensionTool`
- `setExtensionToolPath`
- `uninstallExtensionTool`
- `getExtensionRequiredMods`

需要注册外部工具请统一使用 [registerModTool](/reference/context/registerModTool) 与 [registerRequiredModTools](/reference/context/registerRequiredModTools)。
