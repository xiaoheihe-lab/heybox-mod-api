# registerPostInstallerAttributeExtractor

> 在 installer 返回且 SDK 完成 ModType 目标路径路由后、VFS 落盘**之前**运行，基于最终要落地的文件集合提取持久化 Mod 属性（典型场景：FOMOD 交互选择后的实际插件/pak 列表）。

## 签名

```ts
registerPostInstallerAttributeExtractor(
  priority: number,
  extractor: PostInstallerAttributeExtractor,
): void
```

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `priority` | `number` | 优先级（数值越大越优先；同优先级按注册顺序执行） |
| `extractor` | [PostInstallerAttributeExtractor](/reference/types/installer#postinstallerattributeextractor) | `(context: PostInstallerAttributeContext) => Record<string, unknown> \| Promise<...>` |

`PostInstallerAttributeContext` 关键字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `gamePath` | `string \| undefined` | **SDK 1.19+**：基座已知的游戏根目录；路由后 `destination` 可能为绝对路径，裁剪相对路径前须校验归属 |
| `mod` | [DeploymentModIdentity](/reference/types/installer#deploymentmodidentity) | **SDK 1.19+**：基座注入的 `{ modKey, name, version }` |
| `appid` / `gameId` | `number` | 当前游戏 ID |
| `modKey` | `string` | 注册 Mod 唯一键 |
| `installerTypeId` / `modTypeId` | `string` | 命中的 installer 与 ModType ID |
| `stagingPath` | `string` | 解压/暂存目录路径（只读；不可当作游戏根或归档名） |
| `archiveFiles` | `readonly string[]` | 压缩包全部文件列表 |
| `instructions` | `readonly FinalFileInstruction[]` | 最终只读 `copy` / `generatefile` 指令视图 |

## 约束

- **所有权规则**：installer 通过 `attribute` 指令返回的 key 优先保留；多个抽取器之间先声明的 key 归先声明者所有。
- **JSON 兼容校验**：返回值必须是普通对象且所有值均为 JSON 兼容类型（无循环引用、非类实例）；`fomod` 与 `heyboxModType` 为保留字段。
- **确定且无副作用**：允许读取 `stagingPath` 下的源文件，**禁止**写游戏目录、启动外部工具或弹窗询问用户。
- 冲突预览、直接启用、FOMOD 静默复用与重配置均会执行本阶段；抛错会在 VFS 执行前中止。

## 相关类型

- [PostInstallerAttributeContext](/reference/types/installer#postinstallerattributecontext)
- [FinalFileInstruction](/reference/types/installer#finalfileinstruction)
