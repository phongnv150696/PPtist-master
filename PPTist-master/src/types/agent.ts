/**
 * Agent Type Definitions
 * Các kiểu dữ liệu dùng chung cho toàn bộ hệ thống Agent
 */

// ─── Core Slide Types ───────────────────────
export interface SlideDraft {
  title: string
  subtitle?: string
  content: string
  type?: 'cover' | 'contents' | 'content' | 'end' | 'transition' | 'intro'
  isFixedMarker?: boolean
  items?: string[]
  badge?: string
  layoutHint?: string
}

export interface RefinedSlide {
  title: string
  subtitle?: string
  content: string
  layoutHint: string
  type: 'cover' | 'content' | 'end' | 'transition'
  data: {
    title: string
    subtitle?: string
    text: string
    items: string[]
  }
}

// ─── Document Parser Output ─────────────────
export interface ParsedDocument {
  cleanedText: string
  structureType: 'structured' | 'unstructured' | 'markdown'
  hasHeaders: boolean
  hasBullets: boolean
  estimatedSlides: number
  wordCount: number
}

// ─── Quality Review Output ──────────────────
export interface QualityReport {
  passed: boolean
  totalSlides: number
  errors: Array<{
    slideIndex: number
    issue: string
    severity: 'error' | 'warning'
  }>
  suggestions: string[]
  cleanedSlides: SlideDraft[]
}

// ─── Orchestrator State ──────────────────────
export type AgentPhase =
  | 'idle'
  | 'parsing' // DocumentParserAgent
  | 'structuring' // SlideStructureAgent
  | 'refining' // ContentRefinementAgent
  | 'reviewing' // QualityReviewAgent
  | 'done'
  | 'error'

export interface AgentState {
  phase: AgentPhase
  progress: number // 0–100
  message: string
  slides: SlideDraft[]
  report: QualityReport | null
  error: string | null
}

// ─── Orchestrator Options ────────────────────
export interface OrchestratorOptions {
  language: string
  model: string
  rawText: string
}
