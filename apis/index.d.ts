// 门面接口全量再导出（等价于 heybox-mod-api/types 的全部导出）
export * from '../types'

export type ClientInvokeResult = any

export type ClientInvokeErrorType<T = ClientInvokeResult> = {
  status: 'failed' | 'conflict'
  msg: string
  result: T | null
}

/**
 * 客户端调用错误结构（纯类型声明，无运行时实现）。
 * 扩展侧可直接抛出普通 `Error` 并附加 `code` / `status` / `msg` / `result` 字段，基座会跨沙箱序列化透传。
 */
export interface ClientInvokeError<T = any> extends Error {
  status: 'failed' | string
  result: T | null
  msg: string
  /** 稳定的错误码；缺省回退到 status。 */
  code: string
}
