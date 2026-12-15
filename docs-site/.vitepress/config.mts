import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

// GitHub Pages 项目页固定部署在 /heybox-mod-api/ 子路径。
// 本地 dev/build 也用同一 base，保证所见即所得；可用 DOCS_BASE_PATH 覆盖。
const base = process.env.DOCS_BASE_PATH ?? '/heybox-mod-api/'

export default withMermaid(
  defineConfig({
    base,
    lang: 'zh-CN',
    title: 'heybox-mod-api',
    description: '小黑盒 Mod 管理器扩展（extension）开发文档与类型参考（v1.25）',
    cleanUrls: true,
    lastUpdated: true,
    head: [
      [
        'link',
        {
          rel: 'icon',
          href: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22><rect width=%2264%22 height=%2264%22 rx=%2216%22 fill=%22%230f172a%22/><path d=%22M18 22l14-8 14 8v20l-14 8-14-8V22z%22 fill=%22none%22 stroke=%22%2338bdf8%22 stroke-width=%224%22 stroke-linejoin=%22round%22/><path d=%22M18 22l14 8 14-8M32 30v20%22 fill=%22none%22 stroke=%22%2338bdf8%22 stroke-width=%224%22 stroke-linecap=%22round%22/></svg>',
        },
      ],
    ],
    vite: {
      // fastdom（mermaid 依赖）是 CJS 包，dev 模式必须预打包，否则 default 导入失败导致白屏
      optimizeDeps: {
        include: ['fastdom', 'fastdom/extensions/fastdom-promised.js'],
      },
    },
    themeConfig: {
      siteTitle: 'heybox-mod-api',
      search: {
        provider: 'local',
        options: {
          translations: {
            button: {
              buttonText: '搜索文档与 API',
              buttonAriaLabel: '搜索文档与 API',
            },
            modal: {
              noResultsText: '未找到相关结果',
              resetButtonTitle: '清除搜索条件',
              footer: {
                selectText: '选择',
                navigateText: '切换',
                closeText: '关闭',
              },
            },
          },
        },
      },
      nav: [
        { text: '开发指南', link: '/guide/quickstart', activeMatch: '/guide/' },
        { text: '扩展门面', link: '/reference/context/registerGame', activeMatch: '/reference/context/' },
        { text: '工具面 API', link: '/reference/api/events', activeMatch: '/reference/api/' },
        { text: '类型参考', link: '/reference/types/game', activeMatch: '/reference/types/' },
        { text: 'v1.25', link: '/guide/migration-1-25' },
      ],
      sidebar: {
        '/guide/': [
          {
            text: '入门与核心概念',
            items: [
              { text: '快速开始', link: '/guide/quickstart' },
              { text: 'Worker 沙箱与 Node 运行时', link: '/guide/sandbox' },
              { text: '扩展运行时序与生命周期', link: '/guide/lifecycle' },
            ],
          },
          {
            text: '进阶与版本演进',
            items: [
              { text: '复杂游戏适配器实战', link: '/guide/bethesda-and-advanced' },
              { text: 'v1.25 变更与迁移指南', link: '/guide/migration-1-25' },
            ],
          },
        ],
        '/reference/': [
          {
            text: 'API 参考',
            items: [{ text: '总览与速查表', link: '/reference/' }],
          },
          {
            text: '扩展门面 context',
            collapsed: false,
            items: [
              { text: 'registerGame', link: '/reference/context/registerGame' },
              { text: 'registerModType', link: '/reference/context/registerModType' },
              { text: 'registerInstaller', link: '/reference/context/registerInstaller' },
              { text: 'registerAttributeExtractor', link: '/reference/context/registerAttributeExtractor' },
              { text: 'registerPostInstallerAttributeExtractor', link: '/reference/context/registerPostInstallerAttributeExtractor' },
              { text: 'registerManagedDeploymentHook', link: '/reference/context/registerManagedDeploymentHook' },
              { text: 'registerFileMerge', link: '/reference/context/registerFileMerge' },
              { text: 'registerLoadOrder', link: '/reference/context/registerLoadOrder' },
              { text: 'registerModTool', link: '/reference/context/registerModTool' },
              { text: 'registerRequiredModTools', link: '/reference/context/registerRequiredModTools' },
              { text: 'registerExtensionAction', link: '/reference/context/registerExtensionAction' },
              { text: 'registerAction 与 once', link: '/reference/context/registerAction' },
            ],
          },
          {
            text: '工具面 api',
            collapsed: false,
            items: [
              { text: 'events 事件总线', link: '/reference/api/events' },
              { text: 'steam 启动与游戏', link: '/reference/api/steam' },
              { text: 'ui 弹窗与通知', link: '/reference/api/ui' },
              { text: 'fomod 安装向导', link: '/reference/api/fomod' },
              { text: 'path 与 fs', link: '/reference/api/path-fs' },
              { text: 'archive 压缩包', link: '/reference/api/archive' },
              { text: 'vfs 与 loadOrder', link: '/reference/api/vfs-loadorder' },
              { text: 'console、XML 与其他工具', link: '/reference/api/util-misc' },
            ],
          },
          {
            text: '类型参考 types',
            collapsed: false,
            items: [
              { text: 'game 游戏与外部目录', link: '/reference/types/game' },
              { text: 'installer 安装与指令', link: '/reference/types/installer' },
              { text: 'vfs 托管部署与钩子', link: '/reference/types/vfs' },
              { text: 'file-merge 文本合并', link: '/reference/types/file-merge' },
              { text: 'mod-tool 外部工具', link: '/reference/types/mod-tool' },
              { text: 'load-order 加载顺序', link: '/reference/types/load-order' },
              { text: 'fomod 安装向导', link: '/reference/types/fomod' },
              { text: 'steam-prerequisite 前置条件', link: '/reference/types/steam-prerequisite' },
              { text: 'api 门面工具', link: '/reference/types/api' },
              { text: 'ClientInvokeError', link: '/reference/types/client-invoke-error' },
            ],
          },
        ],
      },
      outline: { level: [2, 3], label: '本页目录' },
      socialLinks: [{ icon: 'github', link: 'https://github.com/xiaoheihe-lab/heybox-mod-api' }],
      docFooter: { prev: '上一页', next: '下一页' },
      lastUpdated: { text: '最后更新' },
      returnToTopLabel: '回到顶部',
      sidebarMenuLabel: '菜单',
      darkModeSwitchLabel: '主题切换',
    },
  }),
)
