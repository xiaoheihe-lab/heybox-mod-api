# 扩展沙箱与 Node 运行时

## 执行与隔离模型

每个游戏 `appid` 在独立 Node `worker_threads` Worker 中运行对应的 extension 代码，主线程仅保存序列化后的配置与同签名 callback proxy：

- 切换游戏不会主动销毁旧 Worker，以便后台安装、外部工具结果回调继续完成。
- 真实函数（`queryPath`、`test`、`install`、`deserializeLoadOrder`、`merge`、`beforeRun` 等）始终驻留在 Worker 闭包内。
- 非 `default` 扩展加载失败时回退到 `default` 扩展；仅当 `default` 也失败才向上报错。

### 扩展加载优先级

1. **开发者本地覆盖路径**（`developer`）
2. **远端扩展配置**（`remote`）
3. **内置按 appid 扩展**（`local`，`extensions/<appid>.cjs`）
4. **通用兜底扩展**（`default`，`extensions/default.cjs`）

## 允许的 Node 内置模块（SDK 1.19+）

Worker 运行时通过受控 `require` 按显式白名单开放以下 **27 个 Node 内置模块**（同时支持裸名与 `node:` 前缀）：

| 类别 | 允许模块 |
| --- | --- |
| 文件、路径与外部进程 | `fs`、`fs/promises`、`path`、`path/posix`、`path/win32`、`os`、`child_process` |
| 基础工具 | `buffer`、`events`、`util`、`util/types`、`string_decoder`、`url`、`querystring`、`assert`、`assert/strict` |
| 流与定时 | `stream`、`stream/promises`、`stream/consumers`、`stream/web`、`timers`、`timers/promises` |
| 加密、压缩、文本与计时 | `crypto`、`zlib`、`readline`、`readline/promises`、`perf_hooks` |

### 只读兼容 `process`

`require('process')` / `require('node:process')` 与全局 `process` 指向同一个只读冻结对象，包含：

- `env`（Worker 启动时的环境变量快照，冻结对象）
- `pid`、`platform`、`arch`、`version`、`versions`、`execPath`
- `cwd()`、`nextTick()`、`hrtime()`、`hrtime.bigint()`、`uptime()`

不提供 `exit`、`chdir`、`binding`、`mainModule`、`getBuiltinModule` 等控制或模块加载入口；环境变量可能包含敏感信息，不得打印到控制台或外发。

### 明确禁止的模块与特性

- `electron` 及任意 `electron/*` 子路径；
- `module`、`vm`、`worker_threads`、未列出的内置模块；
- 任意外部 npm 包及相对/绝对文件路径 `require`（内部模块须由构建器打入单文件 CommonJS 产物）；
- 动态 `import()`（未提供 loader）；
- `globalThis.require`、`globalThis.module`、`globalThis.exports` 均被隐藏。

> 注意：Worker 沙箱面向可信游戏适配器，定位是**故障隔离与宿主 API 解耦**，而非针对不可信代码的强安全沙箱。普通 Mod 内容仍应通过 installer `instructions` 交由 VFS 托管，不可直接用 `fs` 绕过 VFS 的冲突、回滚与卸载记录。

## RPC Proxy 与同步本地工具

- `context.api` 底层使用通用 RPC Proxy 记录属性路径并发往主线程白名单校验；**不要**对 `context.api.*` 使用展开运算符 `{ ...api }`、`Object.keys` 或 `JSON.stringify`。
- 纯同步本地 override（不消耗 RPC）：`events`、`util.path`、`util.sanitizeFilename`、`util.pathPattern`、`util.console`。
- 其余方法均经 RPC 返回 `Promise`。

## 日志、超时与热重载保活

- **开发者控制台**：`context.api.util.console.log/warn/error` 与沙箱全局 `console` 共享日志流，自动展开对象与 `Error`（含 `stack`），超长输出截断至 1200 字符。
- **回调耗时与超时**：单次扩展回调默认超时 **10 分钟**；耗时达到或超过 **200ms** 会在开发控制台打印慢回调告警。
- **热重载排队与保活**：当扩展回调正在执行、或用户启动的外部 Mod 工具仍在运行（含 `afterRun` 阶段）时，SDK 会持有 Worker 引用计数，开发期热重载请求会自动排队直至空闲后再切换。
