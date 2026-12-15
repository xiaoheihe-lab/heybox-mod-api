# Steam 前置条件（官方工具 / DLC）

Steam 前置条件用于引导用户通过 Steam 安装游戏级官方工具、DLC 或运行库（例如 Cyberpunk 2077 的 REDmod DLC），区别于创意工坊前置 Mod（`EXTENSION_REQUIRED_MODS_MISSING`）。

## 声明方式

在 `context.registerGame({ steamPrerequisites })` 中声明：

```ts
context.registerGame({
  id: 1091500,
  queryPath: findGamePath,
  steamPrerequisites: [
    {
      id: 'cyberpunk-redmod',
      steamAppId: 2060310,
      presentation: {
        title: '需要安装 REDmod',
        content: '请在 Steam 商店免费领取并安装 REDmod DLC。',
        imageUrl: 'https://example.invalid/redmod.jpg', // 须使用 HTTPS
        installButtonText: '前往 Steam 安装',
        openingText: '正在打开 Steam...',
        openFailedText: '无法拉起 Steam',
        recheckButtonText: '已安装，重新检测',
        checkingText: '检测中...',
        notFoundText: '暂未检测到 REDmod',
        checkFailedText: '检测失败',
      },
      // 可选：按当前已注册 Mod 清单决定本项是否适用（SDK 1.19+）
      isRequired: ({ mods }) => Boolean(mods?.some((m) => m.metaInfo?.isRedmod)),
      check: ({ gamePath }) => hasRedmodFiles(gamePath),
    },
  ],
})
```

## 触发时机与条件性前置（SDK 1.19+）

- 检查原因 `reason` 支持：`'game-open'`、`'manual-recheck'`、`'view-enter'`、**`'mod-change'`**。
- 上下文 `SteamPrerequisiteCheckContext` 携带 `{ appid, gameId, gamePath, reason, mods? }`，其中 `mods` 为当前全部已注册 Mod 快照（含已禁用 Mod）。
- **`isRequired(context)`**：可选钩子，返回 `false` 时 UI 省略该项并跳过 `check`。当游戏声明了 `isRequired` 时，Mod 启用/禁用/卸载以及已禁用 FOMOD 重配置后，SDK 会自动使用最新库存以 `reason: 'mod-change'` 刷新检查。
- 检查必须本地、只读且快速，且为**非阻塞提示**：缺失前置不会阻断或回滚 VFS 操作；真正调用官方工具前，适配器仍须二次校验可执行文件是否存在。
- SDK 依据 `steamAppId` 自动构造受信任的 `steam://openurl/https://store.steampowered.com/app/{steamAppId}/`，扩展不可传入任意协议 URL。
