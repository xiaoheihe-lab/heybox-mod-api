# file-merge 类型参考

对应源文件：`types/file-merge.d.ts`（SDK 1.19+ 新增）。

## FileMergeReason

```ts
export type FileMergeReason = 'enable' | 'disable' | 'reorder'
```

## FileMergeContribution

```ts
export interface FileMergeContribution {
  modKey: string
  /** HashPool 中该 Mod 原始贡献文件的物理路径（只读，切勿原地改写） */
  path: string
  metaInfo: Record<string, unknown>
}
```

## FileMergeContext

```ts
export interface FileMergeContext {
  gamePath: string
  targetPath: string
  reason: FileMergeReason
  /** 首次接管时由 VFS 备份的原始游戏文件物理路径（若存在） */
  baseFile?: string
  /** 上一轮合并输出文件在 HashPool 中的物理路径 */
  previousFile?: string
  /** 磁盘上当前生效目标文件的绝对路径 */
  liveFile: string
  /** 上一轮合并返回的持久化状态 */
  state?: Record<string, unknown>
  /** 按当前部署顺序排列的所有有效 Mod 原始贡献 */
  files: FileMergeContribution[]
}
```

## FileMergeResult

```ts
export interface FileMergeResult {
  data: string
  encoding?: 'utf8' | 'utf16le'
  /** 可选刷新后的基线文本（如保留玩家手工修改） */
  baseData?: string
  state?: Record<string, unknown>
}
```

## FileMergeRegistration

```ts
export interface FileMergeRegistration {
  id: string
  test(targetPath: string, gamePath: string): boolean | Promise<boolean>
  merge(context: FileMergeContext): FileMergeResult | Promise<FileMergeResult>
}
```
