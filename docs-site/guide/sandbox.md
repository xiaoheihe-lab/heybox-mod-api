# Worker 沙箱与 Node 运行时

从 `@heybox/hb-pc-mod-sdk` `1.19` 起，扩展运行在独立的 Node `worker_threads` Worker 中：既保留与主线程的故障隔离和 API 解耦，又按显式白名单开放常用 Node 内置模块，使复杂游戏适配器（如解析二进制插件头、读写配置文件、准备工具配置）无需绕弯。

## 加载优先级与隔离模型

```mermaid
flowchart LR
    A[setGameConfig appid] --> B{开发者本地覆盖?}
    B -->|是| W[独立 Worker 线程<br/>按 appid 长期缓存]
    B -->|否| C{远端扩展配置?}
    C -->|是| W
    C -->|否| D{内置 appid.cjs?}
    D -->|是| W
    D -->|否| E[内置 default.cjs] --> W
```

- **按 `appid` 独立隔离**：每个游戏一个 Worker，切换游戏不会销毁旧 Worker，保证后台下载/安装或外部工具结果回调继续完成。
- **函数闭包留在 Worker**：`registerGame`、`registerInstaller`、`registerLoadOrder`、`registerFileMerge`、`registerModTool` 等传入的函数均保存在 Worker 侧 `callbackStore`，主线程仅持有同签名 RPC proxy。
- **故障回退**：非 `default` 扩展初始化失败时自动回退到 `default` 扩展；仅 `default` 也失败时才向上报错。

## 允许的 Node 内置模块（27 项）

Worker 侧通过受控 `require` 按显式白名单提供以下模块（同时支持普通名称与 `node:` 前缀）：

| 类别 | 允许模块 |
| --- | --- |
| 文件、路径与子进程 | `fs`、`fs/promises`、`path`、`path/posix`、`path/win32`、`os`、`child_process` |
| 基础与编码工具 | `buffer`、`events`、`util`、`util/types`、`string_decoder`、`url`、`querystring`、`assert`、`assert/strict` |
| 流与定时器 | `stream`、`stream/promises`、`stream/consumers`、`stream/web`、`timers`、`timers/promises` |
| 加密、压缩、文本与计时 | `crypto`、`zlib`、`readline`、`readline/promises`、`perf_hooks` |

### 只读兼容 `process`

`require('process')`、`require('node:process')` 与全局 `process` 指向同一个只读冻结对象，包含：

- `env`（Worker 启动时的环境变量快照，已冻结）
- `pid`、`platform`、`arch`、`version`、`versions`、`execPath`
- `cwd()`、`nextTick()`、`hrtime()` / `hrtime.bigint()`、`uptime()`

不提供 `exit`、`chdir`、`binding`、`mainModule`、`getBuiltinModule` 等进程控制或原生加载入口。

::: warning 环境变量保密
`process.env` 可能包含用户的凭据或私有路径，**严禁**整份打印到 `console` 或写入游戏/诊断文件。
:::

## 明确禁止的模块与行为

| 禁止项 | 说明 |
| --- | --- |
| `electron` / `electron/*` | 明确拦截；宿主能力一律通过 `context.api` 访问 |
| `module` / `vm` / `worker_threads` | 禁止绕过受控模块加载器或创建子解释器 |
| 未列出的内置模块 | 子路径逐项列举，不因开放 `fs` 而开放未列出的子模块 |
| 外部 npm 包 / 相对文件路径 | 所有业务依赖必须打包进单个 CommonJS 产物 |
| 动态 `import()` | 未提供 ESM 动态加载器，禁止绕过 `safeRequire` |
| `globalThis.require` / `module` / `exports` | 全局已隐藏，仅向模块入口参数注入受控 `require` |

::: info 安全边界与工程职责
开放原生 `fs` 与 `child_process` 意味着 Worker 面向**可信游戏适配器**提供的是**故障隔离与宿主解耦**，而非针对不可信代码的强安全沙箱：
- 普通 Mod 文件仍应通过 `registerInstaller` 产出 `instructions` 交由 VFS 管理，**不要**在 installer 中直接用 `fs` 写游戏目录绕过冲突预检、备份与卸载追踪。
- Node `fs` 适合在 `registerFileMerge`、`registerLoadOrder`、`registerModTool` 与受管理钩子中解析游戏配置、读取二进制头（如 `.esm`/`.esp` 插件头）或维护工具清单。
- 外部可交互 GUI / CLI 工具优先通过 [registerModTool](/reference/context/registerModTool) 托管，享受单游戏互斥锁、热重载保活与 UI 统一入口。
:::

## `context.api` RPC Proxy 规则

`context.api` 是基于 `Proxy` 的远程调用门面：每次属性访问都会记录调用路径（如 `['util', 'steam', 'getLaunchOptions']`），调用时经主线程白名单校验并执行。

```ts
// ✅ 支持：解构到子对象或动态属性名均可形成相同 RPC 路径
const steam = context.api.util.steam
const entries = await steam.getLaunchOptions(1091500)

// ❌ 禁止：Proxy 不是普通数据对象
const copy = { ...context.api.util.steam }
Object.keys(context.api.util)
JSON.stringify(context.api.util)
```

### Worker 本地同步 vs 主线程异步 RPC

| 成员 | 执行位置 | 同步/异步 |
| --- | --- | --- |
| `api.events` | Worker 本地 | 同步触发（监听者异步执行） |
| `api.util.path` | Worker 本地 | 同步 |
| `api.util.sanitizeFilename` | Worker 本地 | 同步 |
| `api.util.pathPattern` | Worker 本地 | 同步 |
| `api.util.console` | Worker 本地 | 同步（转发到开发控制台日志流） |
| `api.vfs` / `api.loadOrder` | 主线程 RPC | 异步 `Promise` |
| `api.util.GameStoreHelper` / `steam` / `ui` / `fomod` / `fs` / `archive` / `fileParseApi` | 主线程 RPC | 异步 `Promise` |

## 控制台日志、超时与热重载保活

- **开发控制台日志**：`context.api.util.console.log/warn/error` 与沙箱全局 `console` 输出到同一日志流，支持任意参数、对象展开、循环引用保护与 `Error` 堆栈保留（单条超长内容在主线程截断为 1200 字符）。
- **慢回调告警**：任意一次主线程 → Worker 回调执行超过 **200ms** 时，开发控制台会记录一条 `warn` 告警，方便定位性能瓶颈。
- **单次回调超时**：默认 **10 分钟**（为 FOMOD / UI 交互留足等待时间，仍建议在 `ui.request` 显式传入 `timeoutMs`）。
- **Worker 保活与热重载排队**：当存在进行中的扩展回调、正在安装的外部工具包、或正在运行（含 `afterRun` 阶段）的外部工具时，Worker 引用计数 `refCount > 0`，此时触发的开发期热重载不会强杀 Worker，而是自动排队至空闲后无缝切换。
