# 快速开始

## 这是什么

`heybox-mod-api` 是小黑盒 Mod 管理器扩展（extension）的 **TypeScript 类型声明包与开发文档**（当前 `v1.25.0`，对齐 Mod 管理器 `1.25.x` 与 `@heybox/hb-pc-mod-sdk`）。

每款游戏的 Mod 适配逻辑由一个入口函数注册：

```ts
import type { IExtensionContext } from 'heybox-mod-api'

export default async function main(context: IExtensionContext) {
  // 1. 必选：注册游戏（含 queryPath、可选 externalRoots / steamPrerequisites）
  // 2. 注册 ModType 与 Installer
  // 3. 按需注册 FileMerge、LoadOrder、ModTool、ManagedDeploymentHook 等高级能力
}
```

扩展运行在独立的 **Node Worker 沙箱**中：

- 必须通过 `context` 门面与 Mod 管理器基座交互，**禁止访问 Electron、SDK 内部实例或 VFS 私有状态**；
- 从 SDK 1.19 起，Worker 内明确开放 **`fs`、`fs/promises`、`path`、`os`、`child_process`、`crypto`、`zlib` 等 27 个 Node 内置模块**及只读 `process`，详见 [Worker 沙箱与 Node 运行时](/guide/sandbox)。

## 安装类型包

```bash
npm install -D heybox-mod-api
```

可以从根入口或子路径导入类型：

```ts
import type {
  IExtensionContext,
  IExtensionApi,
  GameConfig,
  FileMergeRegistration,
  ModToolRegistration,
  LoadOrderRegistration,
} from 'heybox-mod-api'

// 或按子路径导入：
import type { GameConfig, ExternalInstallRootDeclaration } from 'heybox-mod-api/types'
import type { IExtensionContext, ClientInvokeError } from 'heybox-mod-api/apis'
```

## 最小可运行扩展

```ts
import type { IExtensionContext } from 'heybox-mod-api'

const GAME_ID = 1091500

export default function main(context: IExtensionContext) {
  const { api } = context

  // 1. 注册游戏（必须在 main 中最先调用）
  context.registerGame({
    id: GAME_ID,
    queryPath: async () => (await api.util.GameStoreHelper.findByAppId(GAME_ID))?.gamePath,
  })

  // 2. 注册 ModType：决定此类 Mod 安装到哪里
  context.registerModType(
    'example-mod',
    25, // priority 越大越优先
    (gameId) => Number(gameId) === GAME_ID,
    (game) => api.util.pathPattern(game, '{gamePath}/Mods'),
    (files) => files.some((file) => file.toLowerCase().endsWith('.pak')),
    { name: 'Example Mod' },
  )

  // 3. 注册 Installer：从压缩包文件清单生成安装指令
  context.registerInstaller(
    'example-mod',
    10,
    (files) => files.some((file) => file.toLowerCase().endsWith('.pak')),
    (files, _stagingPath, options) => {
      api.util.console.log('开始生成安装指令', options?.mod?.modKey)
      return {
        instructions: files
          .filter((file) => file.toLowerCase().endsWith('.pak'))
          .map((file) => ({
            type: 'copy' as const,
            source: file,
            destination: file,
          })),
      }
    },
  )
}
```

::: tip 一句话理解核心分工
- `registerGame` 告诉基座**游戏在哪里**，并可选声明外部受控目录（`externalRoots`）与 Steam 前置。
- `registerModType` 决定**目标安装目录**。
- `registerInstaller` 只生成**声明式安装指令**（`copy` / `generatefile` / `attribute`），由基座统一执行硬链接/复制落盘、备份原文件、冲突预检与卸载回滚。
:::

## 打包与目录约定

扩展代码必须打包为**单文件 CommonJS（`.cjs` / `.js`）**，将内部依赖打入产物，仅保留 Worker 允许的 Node 内置模块为 `external`：

```text
src/
  index.ts        # 入口，default export main(context)
  constants.ts    # appid、modType id、外部目录常量
  installers.ts   # registerModType / registerInstaller
  fileMerge.ts    # registerFileMerge（可选）
  loadOrder.ts    # registerLoadOrder（可选）
  tools.ts        # registerModTool / registerRequiredModTools（可选）
dist/
  index.cjs       # 构建出的单文件 CommonJS 扩展产物
```

::: warning 不要使用动态 `import()` 或未打包的 npm 依赖
Worker 沙箱未提供动态 `import()` loader，也不解析 `node_modules` 或相对路径模块。TypeScript 静态 `import` 需由 esbuild / rollup / tsup 编译为 CommonJS `require`。
:::

## 本地调试与热重载

1. 在小黑盒 Mod 管理器的**本地开发者面板**中为对应 `appid` 指定构建产物路径（例如 `dist/index.cjs`）；开发者覆盖优先级高于远端与内置扩展。
2. 扩展内通过 `context.api.util.console.log/warn/error` 或 `console.log/warn/error` 输出日志，实时汇总到内置开发控制台（支持对象展开与完整 `Error.stack`）。
3. 重建产物后支持自动/手动热重载；若当前存在执行中的回调或运行中的外部 Mod 工具，重载请求会自动排队待空闲后切换。
4. 发布前运行类型检查确认零报错：

```bash
npx tsc --noEmit
```

## 下一步

- [Worker 沙箱与 Node 运行时](/guide/sandbox)：查看允许的 27 个 Node 模块、RPC Proxy 与超时限制。
- [扩展运行时序与生命周期](/guide/lifecycle)：理解多部署路线、`before*`/`after*` 钩子、FileMerge 与 LoadOrder 联动。
- [复杂游戏适配器实战](/guide/bethesda-and-advanced)：完整掌握 Bethesda / REDmod 类游戏的进阶组合用法。
- [API 参考总览](/reference/)：按门面、工具面与类型域快速查阅。
