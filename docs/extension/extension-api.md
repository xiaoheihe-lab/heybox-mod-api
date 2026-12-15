# context.api 工具面

`context.api`（类型为 `IExtensionApi`）按能力分为顶层域与 `util` 子面：

## 顶层能力

- `events`（`on` / `once` / `removeListener` / `emit`）、`onAsync`、`emitAndAwait`：Worker 本地事件总线，仅当前扩展可见。
- `vfs.runManagedDeploymentMutation(options, callback)`：以快照 + 事务方式迁移/接纳托管部署或批量更新元数据。
- `loadOrder.deploy(providerId)`：进入对应 LoadOrder provider 的串行部署队列并执行序列化，返回最新 `LoadOrderSnapshot`。

## `api.util` 子面

| 成员 | 执行位置 | 说明 |
| --- | --- | --- |
| `GameStoreHelper` | 主线程 RPC | `findByAppId` / `getGameInfoByAppid` / `initialize` / `refreshStore`（Worker 内调用均返回 Promise） |
| `steam` | 主线程 RPC | `findByAppId` / `getLaunchOptions` / `setLaunchOptions` / `ensureLaunchOptionArgument` / `clearLaunchOptions` / `launchClient` |
| `ui` | 主线程 RPC | `request(payload, options?)`（双向弹窗询问，自动注入可信 appid）与 `notify(payload)`（单向通知） |
| `fomod` | 主线程 RPC | `requestStep` / `closeSession` / `resolveFileDependencies(paths)`（校验游戏根目录 `gamePath` 下相对路径是否存在，返回 `'Active' \| 'Missing'`） |
| `path` | Worker 本地同步 | `sep` / `join` / `normalize` / `basename` / `dirname` / `extname`（拦截 `\0`） |
| `fs` | 主线程 RPC | 受限只读代理：`stat` / `readdir` / `readFile`（及 `*Async` 别名）；复杂本地读写可直接使用 Node `require('node:fs/promises')` |
| `archive` | 主线程 RPC | `extractZip` / `extractRar` / `extract7z` / `extract` / `list`（及 `*Async` 别名）；不支持加密归档 |
| `fileParseApi` | 主线程 RPC | `parseXmlToObject(xml)` 与 `buildXmlFromObject(value)`（基于 `xml2js`） |
| `sanitizeFilename(name, fallback?)` | Worker 本地同步 | 清洗非法文件名字符、末尾点空格及 Windows 保留设备名 |
| `pathPattern(game, template)` | Worker 本地同步 | 替换 `{gamePath}` 占位符 |
| `console` | Worker 本地同步 | `log` / `warn` / `error`，输出至内置开发控制台日志流 |
