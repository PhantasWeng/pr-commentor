import { UILanguage } from './settings'
import { TemplateKind, TemplateState } from './templates'

/** A PR, or a branch comparison that may become one. */
export interface PageTarget {
  owner: string
  repo: string
  pullNumber?: number  // set on /pull/* pages
  base?: string        // set on /compare/* pages
  head?: string        // set on /compare/* pages
}

export interface GeneratePayload extends PageTarget {
  /** One-time instructions typed on the PR page, applied after the template. */
  instruction?: string
}

export interface GenerateSummaryMessage {
  type: 'GENERATE_SUMMARY'
  payload: GeneratePayload
}

export interface GenerateTitleMessage {
  type: 'GENERATE_TITLE'
  payload: GeneratePayload
}

/** Everything the button's menu shows. Goes through the background so API keys stay out of the page. */
export interface GetMenuMessage {
  type: 'GET_MENU'
}

export interface MenuData extends TemplateState {
  uiLanguage: UILanguage
}

export interface SetActiveTemplateMessage {
  type: 'SET_ACTIVE_TEMPLATE'
  payload: { kind: TemplateKind; id: string }
}

export interface OpenTemplateSettingsMessage {
  type: 'OPEN_TEMPLATE_SETTINGS'
  payload: { kind: TemplateKind }
}

/** Each message type with the data a successful response carries. */
export interface ResponseData {
  GENERATE_SUMMARY: string
  GENERATE_TITLE: string
  GET_MENU: MenuData
  SET_ACTIVE_TEMPLATE: null
  OPEN_TEMPLATE_SETTINGS: null
}

export type ExtensionMessage =
  | GenerateSummaryMessage
  | GenerateTitleMessage
  | GetMenuMessage
  | SetActiveTemplateMessage
  | OpenTemplateSettingsMessage

export interface MessageResponseSuccess<T> {
  success: true
  data: T
}

export interface MessageResponseError {
  success: false
  error: string
}

export type MessageResponse<T = unknown> = MessageResponseSuccess<T> | MessageResponseError
