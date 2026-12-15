/**
 * 文件合并域（File Merge）：在现有 VFS 部署生命周期内按需聚合同一目标文本文件（如 INI / XML / JSON）
 */

/** 触发文件合并的原因 */
export type FileMergeReason = 'enable' | 'disable' | 'reorder'

/** 参与聚合的单个 Mod 原始贡献（始终指向不可变的原始输入，而非上一轮合并产物） */
export interface FileMergeContribution {
  modKey: string
  /** HashPool 中该 Mod 原始贡献文件的物理路径（只读，切勿原地改写） */
  path: string
  metaInfo: Record<string, unknown>
}

/** 传给 `FileMergeRegistration.merge` 的完整上下文 */
export interface FileMergeContext {
  gamePath: string
  /** 目标文件路径（与 VFS 状态栈键一致，可能为相对路径或绝对路径） */
  targetPath: string
  /** 触发原因：启用、禁用（含移除非栈顶贡献）或加载顺序重排后的重建 */
  reason: FileMergeReason
  /** 首次接管时由 VFS 备份的原始游戏文件物理路径（若存在） */
  baseFile?: string
  /** 上一轮合并输出文件在 HashPool 中的物理路径（可用于与 `liveFile` 对比以保留玩家手工编辑） */
  previousFile?: string
  /** 磁盘上当前生效目标文件的绝对路径 */
  liveFile: string
  /** 上一轮合并返回的持久化状态（经 Manifest 跨重启恢复） */
  state?: Record<string, unknown>
  /** 按当前部署顺序排列的所有有效 Mod 原始贡献，不含之前的合并产物 */
  files: FileMergeContribution[]
}

/** `FileMergeRegistration.merge` 返回的合并产物 */
export interface FileMergeResult {
  /** 最终要原子写入目标文件的文本内容 */
  data: string
  /** 输出文本编码；默认 `'utf8'` */
  encoding?: 'utf8' | 'utf16le'
  /** 可选刷新后的基线文本（例如把玩家自上次部署后的修改保留到全部 Mod 移除后的原版基线） */
  baseData?: string
  /** 可选 JSON 可序列化状态，随 Manifest 持久化并传入下一轮合并 */
  state?: Record<string, unknown>
}

/**
 * 文本文件聚合器注册配置（通过 `context.registerFileMerge` 注册）。
 *
 * 注意：需要走文件合并的 `copy` / `generatefile` 指令须显式声明 `conflictPolicy: 'overwrite'`，
 * 以告知冲突预检该文件冲突由合并器接管。
 */
export interface FileMergeRegistration {
  /** 合并器唯一标识（同游戏内不可重复，持久化写入状态栈） */
  id: string
  /** 判断目标路径是否由本合并器接管（支持异步） */
  test(targetPath: string, gamePath: string): boolean | Promise<boolean>
  /** 读取基线与各 Mod 原始贡献并产出合并后的文本与状态 */
  merge(context: FileMergeContext): FileMergeResult | Promise<FileMergeResult>
}
