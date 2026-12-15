---
layout: home

hero:
  name: heybox-mod-api
  text: 小黑盒 Mod 管理器扩展开发
  tagline: 对齐 Mod 管理器 v1.25 的完整 TypeScript 门面声明、Worker 运行时边界、生命周期时序与 API 参考
  actions:
    - theme: brand
      text: 快速开始
      link: /guide/quickstart
    - theme: alt
      text: 复杂游戏实战
      link: /guide/bethesda-and-advanced
    - theme: alt
      text: API 速查表
      link: /reference/
    - theme: alt
      text: v1.25 更新说明
      link: /guide/migration-1-25

features:
  - icon: 📦
    title: 强类型门面声明（v1.25.0）
    details: 完整覆盖 IExtensionContext、IExtensionApi 与 10 个功能域类型定义，与小黑盒 Mod 管理器 v1.25 实时对齐。
  - icon: 🧩
    title: Worker 沙箱 + 受控 Node 运行时
    details: 独立 Worker 故障隔离，白名单开放 fs、path、os、child_process、crypto 等 27 个 Node 内置模块与只读 process。
  - icon: 🗂️
    title: 游戏外部受控目录 externalRoots
    details: 在 registerGame 显式声明 My Games / Documents / LocalAppData 等受控目录，兼顾直装路径与 VFS 安全守卫。
  - icon: 🔀
    title: 原子文本聚合 registerFileMerge
    details: 在现有 VFS 事务内合并多 Mod 共享 INI / XML / JSON，自动保留原版与玩家基线，禁用与排序后自动重算。
  - icon: 🧰
    title: 外部工具托管 registerModTool
    details: 统一管理外部工具启动、单游戏互斥、Worker 保活、用户自定义路径、工具层级，以及 package / installMod / 外站引导等多种安装方式。
  - icon: 📑
    title: 新一代 Load Order 与交互式安装
    details: 支持单条独立开关、通配符覆盖直装 Mod、槽位与告警、内置 archive_root_select 选根弹窗与文件覆盖共存策略。
---

<div class="home-overview">

## 扩展与基座协作全景

```mermaid
flowchart LR
    subgraph Worker["Extension Worker 沙箱（CommonJS）"]
        EXT["main(context)"]
        NODE["27 个 Node 内置模块<br/>fs / path / child_process / ..."]
    end

    subgraph Host["Mod 管理器基座（v1.25）"]
        GC["GameContext<br/>游戏发现 / externalRoots / Steam 前置"]
        VFS["GameVFS + FileMerge<br/>硬链接/复制部署 · 原子文本聚合 · 回滚栈"]
        LO["LoadOrderManager<br/>排序 · 独立开关 · Revision · 串行队列"]
        TOOLS["ModToolManager<br/>进程互斥 · 直接安装包 · 前置检测"]
    end

    EXT <-->|"contextCall / RPC Proxy"| GC
    GC --> VFS
    GC --> LO
    GC --> TOOLS
    LO -.->|"serialize 后自动重建"| VFS
    TOOLS -.->|"运行期互斥与 Worker 保活"| GC
```

## 推荐阅读路径

<div class="home-grid">
  <a class="home-card" href="./guide/quickstart">
    <span class="home-card-tag">入门</span>
    <div class="home-card-title">5 分钟写出第一个扩展</div>
    <div class="home-card-desc">安装类型包、注册游戏与 Installer、用 CommonJS 打包并在开发控制台实时调试。</div>
  </a>
  <a class="home-card" href="./guide/sandbox">
    <span class="home-card-tag">运行时</span>
    <div class="home-card-title">Worker 沙箱与 Node 模块名单</div>
    <div class="home-card-desc">了解允许/禁止的 Node 模块、只读 process、RPC Proxy 规则与热重载保活机制。</div>
  </a>
  <a class="home-card" href="./guide/lifecycle">
    <span class="home-card-tag">架构</span>
    <div class="home-card-title">多路线部署与完整生命周期</div>
    <div class="home-card-desc">理清直装/适配器/手动三条路线，以及 before/after 钩子、FileMerge 与 LoadOrder 联动时序。</div>
  </a>
  <a class="home-card" href="./guide/bethesda-and-advanced">
    <span class="home-card-tag">实战</span>
    <div class="home-card-title">Bethesda / REDmod 级复杂适配</div>
    <div class="home-card-desc">一站式掌握 externalRoots、INI 合并、带槽位与开关的插件排序、以及外部工具箱接入。</div>
  </a>
</div>

</div>
