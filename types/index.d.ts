/**
 * 扩展门面类型总入口：按功能域拆分，此文件仅做统一再导出
 *
 * - fomod / load-order / steam-prerequisite：交互向导、加载顺序与前置条件域
 * - file-merge / mod-tool：文本文件聚合与外部 Mod 工具域
 * - game：游戏注册域（GameConfig、ExternalInstallRootDeclaration、IGameStoreHelper、本地 Mod 标记）
 * - installer：安装时序域（ModTypeRule、DeploymentOptions、InstallInstruction、installer、属性抽取）
 * - vfs：托管部署域（ManagedDeploymentMutation、FileOverrideConflictStrategy、ManagedDeploymentHookPhase）
 * - api：门面 API 域（IExtensionApi 及其工具子面）
 * - context：扩展门面域（IExtensionContext、入口签名、Vortex 辅助类型）
 */
export * from './fomod'
export * from './load-order'
export * from './steam-prerequisite'
export * from './file-merge'
export * from './mod-tool'
export * from './game'
export * from './installer'
export * from './vfs'
export * from './api'
export * from './context'
