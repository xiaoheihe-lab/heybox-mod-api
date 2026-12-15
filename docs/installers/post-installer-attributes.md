# Post-Installer 属性抽取

`context.registerPostInstallerAttributeExtractor(priority, extractor)` 在匹配 installer 返回且 SDK 完成 ModType 目标路径路由后、VFS 实际落盘**之前**运行，用于根据最终被选中的文件集合（尤其是 FOMOD 交互式安装结果）推导持久化 Mod 元数据。

```ts
context.registerPostInstallerAttributeExtractor(100, async (ctx) => {
  // ctx.gamePath：已知游戏根目录；ctx.mod：{ modKey, name, version }
  // ctx.instructions：仅含 copy 与 generatefile 的只读视图
  return {
    selectedPlugins: ctx.instructions
      .filter((item) => item.type === 'copy' && item.destination.toLowerCase().endsWith('.esp'))
      .map((item) => item.destination),
  }
})
```

## 约束与语义

- `ctx.gamePath` 与 `ctx.mod` 由 SDK 注入；经 ModType 路由后 `destination` 可能是绝对路径，需要游戏相对路径时应先验证其位于 `ctx.gamePath` 内再裁剪。
- 按 `priority` 降序、同优先级按注册顺序执行；**先声明的 key 归先声明者所有**，且不可覆盖 installer 通过 `attribute` 指令显式返回的同名 key。
- 返回值必须为 JSON 兼容普通对象（非数组、无循环引用、非类实例）；`fomod` 与 `heyboxModType` 为保留字段。
- 冲突预览、直接启用、FOMOD 静默复用与重配置共用同一抽取阶段；抽取器抛错会在 VFS 执行前中止并向上传递结构化错误。
- 抽取器必须**确定且无副作用**：允许读取 `stagingPath` 下的源文件，禁止写游戏目录、启动外部工具或弹窗询问用户。
