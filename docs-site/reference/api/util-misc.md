# console、XML 与其他工具

> `api.util` 下的开发者控制台日志、商店辅助、XML 读写、文件名清洗与路径模板工具。

## console（SDK 1.19+）

```ts
context.api.util.console.log(...args: unknown[]): void
context.api.util.console.warn(...args: unknown[]): void
context.api.util.console.error(...args: unknown[]): void
```

- Worker **本地同步** override（不消耗 RPC），与沙箱内被接管的全局 `console` 输出到同一开发者控制台日志流。
- 支持任意数量与类型参数：原始值、普通对象、数组及 `Error` 实例（显式保留 `name`、`message`、`stack`）。
- 循环引用自动显示为 `[Circular]`，单条超长展开文本在主线程侧截断为 1200 字符防刷屏。

```ts
context.api.util.console.log('开始安装', { modKey, fileCount: files.length })
context.api.util.console.warn('忽略未知条目', entryPath)
context.api.util.console.error('解析插件头失败', err)
```

## fileParseApi

```ts
parseXmlToObject(xml: unknown): Promise<Record<string, unknown>>
buildXmlFromObject(value: Record<string, unknown>): Promise<string>
```

| 方法 | 说明 |
| --- | --- |
| `parseXmlToObject(xml)` | 基于 `xml2js` 将 XML 文本解析为普通对象 |
| `buildXmlFromObject(value)` | **SDK 1.19+**：将普通对象序列化为 UTF-8 XML 文本（自动带 `<?xml version="1.0" encoding="UTF-8"?>` 声明头） |

## GameStoreHelper

```ts
findByAppId(appId: number | string | Array<number | string>): Promise<{ gamePath: string } | null>
getGameInfoByAppid(appid: number): SteamGameInfo | undefined | Promise<SteamGameInfo | undefined>
initialize(): Promise<void>
refreshStore(): Promise<void>
```

| 方法 | 说明 |
| --- | --- |
| `findByAppId` | 按单个或多个备选 appid 查找游戏安装路径；内部自动初始化并刷新商店数据 |
| `getGameInfoByAppid` | 获取已缓存的 Steam 游戏信息（注意：在 Worker 沙箱内经 RPC 调用返回 `Promise`，建议统一 `await`） |
| `initialize` | 初始化本地 Steam 库扫描缓存 |
| `refreshStore` | 强制重新扫描本地 Steam 库 |

## sanitizeFilename

```ts
sanitizeFilename(name: unknown, fallback?: string): string
```

Worker **本地同步**方法：替换 `<>:"/\|?*` 与控制字符为 `_`，去除尾部点号与空格，折叠连续空白，并在命中 Windows 保留设备名（`con` / `prn` / `aux` / `nul` / `com1-9` / `lpt1-9`）时加 `_` 前缀。结果为空时回退至 `fallback`（默认 `'unnamed'`）。

## pathPattern

```ts
pathPattern(game: { gamePath?: string }, template: string): string
```

Worker **本地同步**方法：把模板中的 `{gamePath}` 替换为实际游戏路径，可在 `registerModType` 的 `getTargetPath` 中直接调用。

## 相关类型

- [IExtensionConsoleApi](/reference/types/api#iextensionconsoleapi)
- [IExtensionFileParseApi](/reference/types/api#iextensionfileparseapi)
- [IGameStoreHelper](/reference/types/game#igamestorehelper) / [SteamGameInfo](/reference/types/game#steamgameinfo)
