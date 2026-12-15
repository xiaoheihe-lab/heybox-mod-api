# path 与 fs

> `api.util.path` 提供 Worker 本地同步路径运算；`api.util.fs` 提供主线程受限只读文件代理。

::: tip 与 Node 内置 `fs` / `path` 的关系（SDK 1.19+）
Worker 沙箱现已开放受控的 Node 内置 `node:fs`、`node:fs/promises`、`node:path`、`node:path/posix`、`node:path/win32`（详见 [Worker 沙箱与 Node 运行时](/guide/sandbox)）：
- 简单只读探测或兼容旧扩展写法时，可继续使用 `api.util.path` 与 `api.util.fs`；
- 在 `registerFileMerge`、`registerLoadOrder`、`registerModTool` 等场景需要读写游戏配置文件、流式解析二进制头时，可直接使用 `import fs from 'node:fs/promises'` 与 `import path from 'node:path'`。
- 无论使用哪种方式，普通 Mod 资产文件仍应通过 installer `instructions` 交由 VFS 管理。
:::

## api.util.path（Worker 本地同步）

```ts
sep: string
join(...segments: unknown[]): string
normalize(filePath: unknown): string
basename(filePath: unknown, ext?: unknown): string
dirname(filePath: unknown): string
extname(filePath: unknown): string
```

所有方法在 Worker 本地同步执行，自动拦截含空字节 `\0` 的非法路径。

## api.util.fs（主线程只读 RPC）

```ts
stat(filePath: unknown): Promise<IExtensionFsStats>
readdir(filePath: unknown): Promise<string[]>
readFile(filePath: unknown, options?: ExtensionFsReadFileOptions): Promise<ExtensionFsReadFileResult>
statAsync(filePath: unknown): Promise<IExtensionFsStats>
readdirAsync(filePath: unknown): Promise<string[]>
readFileAsync(filePath: unknown, options?: ExtensionFsReadFileOptions): Promise<ExtensionFsReadFileResult>
```

- 仅提供只读能力（`stat` / `readdir` / `readFile`），`*Async` 为同实现的历史别名。
- 返回 `Buffer` 时，Worker 代理会自动将跨线程传输的 `Uint8Array` 还原为标准 `Buffer`。
- 空路径或含 `\0` 会抛出 `Invalid extension fs path`。

## 相关类型

- [IExtensionPathApi](/reference/types/api#iextensionpathapi)
- [IExtensionFsApi](/reference/types/api#iextensionfsapi) / [IExtensionFsStats](/reference/types/api#iextensionfsstats)
