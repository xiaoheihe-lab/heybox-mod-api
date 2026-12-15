# Steam 启动参数

`context.api.util.steam` 提供按本地所有 Steam 用户（`userdata/<userId>/config/localconfig.vdf`）读写指定 `appId` 启动参数的能力：

```ts
const entries = await context.api.util.steam.getLaunchOptions(1091500)
const result = await context.api.util.steam.ensureLaunchOptionArgument(1091500, '-modded')
await context.api.util.steam.setLaunchOptions(1091500, '-modded -skipStartScreen')
await context.api.util.steam.clearLaunchOptions(1091500)
await context.api.util.steam.launchClient()
```

## 注意事项

- 推荐使用幂等的 `ensureLaunchOptionArgument(appId, argument)`：它解析引号并按词元不区分大小写检查参数是否已存在，缺失时原地增量修改 `localconfig.vdf` 并读回验证，返回 `{ entries, updatedUserIds, failures }`。
- `argument` 必须是非空、不含空白字符/引号/控制字符的单个参数，否则会抛出 `TypeError`。
- `setLaunchOptions` / `clearLaunchOptions` 会覆盖或清空所有本地 Steam 用户的启动参数，慎用以避免误删玩家自定义启动项。
