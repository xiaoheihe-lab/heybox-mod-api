# registerRequiredModTools

> **SDK 1.19+ 新增**：将工具箱中已注册（或待注册）的任意个外部工具标记为游戏必需前置工具，与 [registerModTool](/reference/context/registerModTool) 解耦，便于区分「必装前置工具」与「可选辅助工具」。

## 签名

```ts
registerRequiredModTools(toolIds: string | readonly string[]): void
```

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `toolIds` | `string \| readonly string[]` | 一个或多个对应 `ModToolRegistration.id` 的工具标识 |

## 示例

```ts
context.registerModTool({
  id: 'skse64',
  title: 'SKSE64 脚本扩展',
  package: {
    source: { kind: 'heybox', modId: 100200 },
    installDir: 'Tools/SKSE64',
    probeFiles: ['skse64_loader.exe'],
  },
  executable: async ({ gamePath }) => ({
    path: `${gamePath}/Tools/SKSE64/skse64_loader.exe`,
    cwd: gamePath,
  }),
})

context.registerModTool({
  id: 'bodyslide',
  title: 'BodySlide（可选工具）',
  executable: async ({ gamePath }) => ({ path: `${gamePath}/Tools/BodySlide/BodySlide x64.exe` }),
})

// 仅把 skse64 声明为必需前置，bodyslide 保持可选
context.registerRequiredModTools(['skse64'])
```

## 运行机制

1. 共享 UI 调用内置动作 `getExtensionRequiredMods` 时，SDK 按注册表检查全部标记为必需的工具：
   - 声明了 `package` 的工具优先通过 `probeFiles` 文件探针判断；
   - 未声明 `package` 的工具调用其 `status({ gamePath, mods: [] })` 检查 `installed === true`。
2. 存在未安装的必需工具且声明了 `heybox` 来源时，返回结构化的 `EXTENSION_REQUIRED_MODS_MISSING`（包含 `kind: 'tool'`、`toolId`、`modId`、`fileId`），由共享 UI 统一引导用户一键安装。
3. 在 `getExtensionTools` 返回的 [ModToolSnapshot](/reference/types/mod-tool#modtoolsnapshot) 中，对应项的 `required` 字段为 `true`。

## 相关页面

- [registerModTool](/reference/context/registerModTool)
- [ModToolSnapshot 类型参考](/reference/types/mod-tool#modtoolsnapshot)
