# ClientInvokeError

> 定义位置：`apis/index.d.ts`。客户端调用错误结构（纯类型声明，无运行时实现）。

## 类型

```ts
export type ClientInvokeResult = any

export type ClientInvokeErrorType<T = ClientInvokeResult> = {
  status: 'failed' | 'conflict'
  msg: string
  result: T | null
}

export interface ClientInvokeError<T = any> extends Error {
  status: 'failed' | string
  result: T | null
  msg: string
  /** 稳定错误码，缺省回退到 status */
  code: string
}
```

| 成员 | 说明 |
| --- | --- |
| `status` | 失败类别（`'failed'` 或自定义） |
| `result` | 附带的结果负载 |
| `msg` | 错误消息 |
| `code` | 稳定错误码；缺省回退到 `status` |

## 在扩展中抛出结构化错误

`heybox-mod-api` 是纯类型声明包，不含运行时构造函数。扩展侧直接抛出标准 `Error` 并附加 `code` / `status` / `msg` / `result` 即可，Worker 沙箱会自动序列化透传这些字段：

```ts
throw Object.assign(new Error('用户取消了目录根选择'), {
  code: 'ARCHIVE_ROOT_CANCELLED',
})
```

## 意义与应用场景

- **结构化失败**：FOMOD 或归档选根取消时抛带 `code: 'FOMOD_INSTALL_CANCELLED'` / `'ARCHIVE_ROOT_CANCELLED'` 的错误，基座会识别为 `Abandoned` 而非故障。
- **跨边界透传**：错误对象的 `name` / `message` / `msg` / `status` / `code` / `result` / `stack` 均会跨 Worker 边界序列化回传给基座。
