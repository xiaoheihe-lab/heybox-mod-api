# fomod 安装向导

> `api.util.fomod` 驱动 FOMOD 风格的分步安装向导：步骤选择、会话关闭与游戏目录文件依赖解析。

## 方法总览

| 方法 | 说明 |
| --- | --- |
| `requestStep` | 向 Web 发起一步选择（主线程 RPC，自动注入可信 `appid`） |
| `closeSession` | 结束当前 session（主线程 RPC，按 `appid` + `sessionId` 清理） |
| `resolveFileDependencies` | 检查**游戏根目录（`gamePath`）下**相对路径的存在状态（`'Active' \| 'Missing'`） |

## requestStep

```ts
requestStep(payload: FomodStepRequest): Promise<FomodStepResponse>
```

[FomodStepRequest](/reference/types/fomod#fomodsteprequest) 关键字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `sessionId` | `string` | 会话标识，同一次安装向导内保持一致 |
| `moduleName` | `string` | 模块名（Mod 名） |
| `stepId` / `stepName` | `string` | 当前步骤标识与名称 |
| `stepIndex` / `totalSteps` | `number` | 进度 |
| `canGoBack` / `isLastStep` | `boolean` | 导航能力 |
| `groups` | [FomodUiGroup[]](/reference/types/fomod#fomoduigroup) | 选项组（`type` 决定选择约束，`options` 为选项列表） |

> `appid` 与 `requestId` 由基座注入，extension 自报值不能改变任务归属。

返回：[FomodStepResponse](/reference/types/fomod#fomodstepresponse)（`{ action: 'next' | 'back' | 'install' | 'cancel', selectedOptionIds? }`）。

## closeSession

```ts
closeSession(payload: FomodSessionClosePayload): void | Promise<void>
```

参数 [FomodSessionClosePayload](/reference/types/fomod#fomodsessionclosepayload)：`{ sessionId, status: 'completed' | 'cancelled' | 'failed', message? }`。

## resolveFileDependencies

```ts
resolveFileDependencies(paths: string[]): Promise<{ states: Record<string, 'Active' | 'Missing'> }>
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `paths` | `string[]` | 相对游戏根目录（`gamePath`）的文件路径数组 |

行为与安全约束：

- 通过主线程检查 `path.resolve(gamePath, relative)` 是否存在，存在返回 `'Active'`，不存在返回 `'Missing'`。
- **禁止**传入绝对路径（如 `C:\...`、`/...`、`\\...`）或含 `..` 越出游戏根目录的路径，否则抛出 `ClientInvokeError`。

## 运行流程与多游戏切换

1. installer 在 `install` 内按需调用 `requestStep` 逐步骤收集用户选择（可借助 `options.fomod?.mode` 与 `storedState` 实现 `reuse` / `reconfigure`）。
2. 主线程注入 sandbox 所属 `appid` 后转发至 Web；仅当前激活游戏的步骤会立即弹窗，非当前游戏的步骤进入挂起队列。
3. 用户切换游戏会 suspend 当前步骤（不回复 `cancel`），切回后自动恢复同一 session。
4. 在合集/批量安装等非交互流程中，`requestStep` 会直接以 `code: 'MOD_CONFIGURATION_REQUIRED'` 拒绝，安装器应直接向上透传以提示用户单独配置。
5. 安装完成、取消或出错时调用 `closeSession` 清理会话。

## 相关类型

- [FomodStepRequest](/reference/types/fomod#fomodsteprequest) / [FomodStepResponse](/reference/types/fomod#fomodstepresponse)
- [FomodUiGroup](/reference/types/fomod#fomoduigroup) / [FomodUiOption](/reference/types/fomod#fomoduioption)
- [FomodStoredState](/reference/types/fomod#fomodstoredstate) / [FomodDeploymentOptions](/reference/types/fomod#fomoddeploymentoptions)
