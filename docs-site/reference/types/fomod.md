# fomod 类型参考

对应源文件：`types/fomod.d.ts`。

## FomodErrorCode

```ts
export type FomodErrorCode =
  | 'FOMOD_INSTALL_CANCELLED'
  | 'FOMOD_INVALID_CONFIG'
  | 'FOMOD_UNSUPPORTED_FEATURE'
  | 'FOMOD_UI_TIMEOUT'
  | 'FOMOD_SESSION_BUSY'
  | 'MOD_CONFIGURATION_REQUIRED'
```

## FomodGroupType

```ts
export type FomodGroupType =
  | 'SelectAny'
  | 'SelectAll'
  | 'SelectExactlyOne'
  | 'SelectAtMostOne'
  | 'SelectAtLeastOne'
```

## FomodOptionType

```ts
export type FomodOptionType =
  | 'Required'
  | 'Recommended'
  | 'Optional'
  | 'NotUsable'
  | 'CouldBeUsable'
```

## FomodUiOption

```ts
export interface FomodUiOption {
  id: string
  name: string
  description?: string
  imageDataUrl?: string
  type: FomodOptionType
  selected: boolean
  disabled: boolean
}
```

## FomodUiGroup

```ts
export interface FomodUiGroup {
  id: string
  name: string
  type: FomodGroupType
  options: FomodUiOption[]
}
```

## FomodStepRequest

```ts
export interface FomodStepRequest {
  appid?: number
  requestId?: string
  sessionId: string
  moduleName: string
  moduleAuthor?: string
  moduleVersion?: string
  moduleWebsite?: string
  moduleImageDataUrl?: string
  stepId: string
  stepName: string
  stepIndex: number
  totalSteps: number
  canGoBack: boolean
  isLastStep: boolean
  groups: FomodUiGroup[]
}
```

## FomodStepResponse

```ts
export interface FomodStepResponse {
  requestId?: string
  action: 'next' | 'back' | 'install' | 'cancel'
  selectedOptionIds?: string[]
}
```

## FomodSessionClosePayload

```ts
export interface FomodSessionClosePayload {
  appid?: number
  sessionId: string
  status: 'completed' | 'cancelled' | 'failed'
  message?: string
}
```

## FomodStoredState

```ts
export interface FomodStoredState {
  schemaVersion: 1
  protocolVersion: '1.0'
  configHash: string
  selections: Record<string, string[]>
  groupSelections: Record<string, string[]>
}
```

## FomodDeploymentOptions

```ts
export interface FomodDeploymentOptions {
  mode?: 'auto' | 'reconfigure' | 'reuse'
  storedState?: FomodStoredState
}
```

## FomodExtensionApi

```ts
export interface FomodExtensionApi {
  requestStep(payload: FomodStepRequest): Promise<FomodStepResponse>
  closeSession(payload: FomodSessionClosePayload): void | Promise<void>
  /** 经主线程校验游戏根目录（gamePath）下相对路径的存在状态（'Active' | 'Missing'） */
  resolveFileDependencies(paths: string[]): Promise<{ states: Record<string, 'Active' | 'Missing'> }>
}
```
