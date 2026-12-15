# heybox-mod-api 文档

小黑盒 Mod 管理器插件扩展（extension）开发文档（对齐 Mod 管理器插件 `1.25.x`）。目录按功能域组织如下：

```text
docs/
  extension/     # 扩展沙箱、Node 运行时边界、门面与工具 API
  game/          # 游戏注册、externalRoots 与 Steam 能力
  installers/    # ModType、installer、多部署路线与属性抽取
  mod/           # Mod 生命周期（enable / disable / uninstall）
  vfs/           # 托管部署、文件合并与加载顺序
  tools/         # 外部 Mod 工具与直接安装包
```

## 文档索引

| 域 | 文档 | 内容 |
| --- | --- | --- |
| extension | [扩展沙箱与 Node 运行时](extension/extension-sandbox.md) | 加载来源、Worker 沙箱边界、27 个受控 Node 模块、RPC Proxy 与热重载保活 |
| extension | [IExtensionContext 门面](extension/extension-context.md) | 全部 12 个注册函数的签名、用途与限制 |
| extension | [context.api 工具面](extension/extension-api.md) | events / steam / ui / fomod / fs / archive / fileParseApi / console 等宿主能力 |
| game | [GameConfig 游戏注册](game/game-config.md) | queryPath、default 绑定、`externalRoots` 安全声明、前置条件与本地 Mod 标记 |
| game | [Steam 启动参数](game/steam-launch-options.md) | 按用户读写启动参数、`ensureLaunchOptionArgument` 幂等追加 |
| game | [Steam 前置条件](game/steam-prerequisites.md) | 官方工具 DLC 检查、条件性 `isRequired` 与 `mod-change` 自动刷新 |
| installers | [ModType 与 installer](installers/installer-and-modtype.md) | 注册、priority、多部署路线、安装指令与 `DeploymentOptions` |
| installers | [Post-installer 属性抽取](installers/post-installer-attributes.md) | 基于最终文件集合、已知 `gamePath` 与 `mod` 身份产出持久化属性 |
| mod | [Enable 时序](mod/mod-enable.md) | 从前置钩子、installer、FileMerge 合并到后置钩子与排序 reconcile |
| mod | [Disable 与 Uninstall](mod/mod-disable-uninstall.md) | 回滚语义、`before*`/`after*` 钩子差异、文件合并重算与工具运行互斥 |
| vfs | [托管部署 Mutation](vfs/managed-deployment-mutation.md) | 事务式部署变更及与 FileMerge / LoadOrder 的边界 |
| vfs | [文本文件合并 File Merge](vfs/file-merge.md) | `registerFileMerge` 原子文本聚合、玩家基线保留与排序后重建 |
| vfs | [加载顺序 Load Order](vfs/load-order.md) | provider 注册、独立开关、外部/锁定条目、槽位/标签/告警与工具栏动作 |
| tools | [外部 Mod 工具 Mod Tools](tools/mod-tools.md) | `registerModTool` / `registerRequiredModTools`、直接安装包与互斥生命周期 |

## 快速开始

- 完整可参考的现代扩展示例见 [EXAMPLE.md](EXAMPLE.md)。
- 在线文档站点（GitHub Pages）：<https://xiaoheihe-lab.github.io/heybox-mod-api/>
- 交互式文档站点源码（VitePress + Mermaid + 本地全文检索）位于 `docs-site/`，运行 `cd docs-site && npm run dev` 后即可本地预览。
