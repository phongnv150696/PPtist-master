/**
 * Agent Hooks — Tự động hóa theo sự kiện
 * Đây là lớp "Hooks" trong kiến trúc Agentic
 * Hooks = Deterministic, NOT controlled by LLM
 * 
 * Các loại hook:
 *   pre-parse    → Trước khi gửi text cho AI
 *   post-divide  → Sau khi slide được chia
 *   on-edit      → Mỗi khi user sửa slide card
 *   post-render  → Sau khi vẽ xong slide
 */

import type { SlideDraft } from '@/types/agent'
import { sanitizeContent, countSlides, saveAgentLog } from '@/agent/tools/agentTools'
import message from '@/utils/message'

// ─────────────────────────────────────────────
// HOOK: pre-parse
// Chạy trước khi văn bản được gửi cho AI phân tích
// Trigger: Khi user nhấn "Phân chia Slide"
// ─────────────────────────────────────────────
export function hookPreParse(rawText: string): string {
  saveAgentLog('hook:pre-parse:start', { length: rawText.length })
  
  // 1. Sanitize encoding & whitespace
  const cleaned = sanitizeContent(rawText)
  
  // 2. Cảnh báo nếu quá dài
  if (cleaned.length > 50000) {
    message.warning('Văn bản quá dài (>50,000 ký tự). Chỉ xử lý 50,000 ký tự đầu tiên.')
    return cleaned.slice(0, 50000)
  }
  
  saveAgentLog('hook:pre-parse:done', { cleanedLength: cleaned.length })
  return cleaned
}

// ─────────────────────────────────────────────
// HOOK: post-divide
// Chạy sau khi AI chia slide xong
// Trigger: Sau khi parsedSlides được cập nhật
// ─────────────────────────────────────────────
export function hookPostDivide(slides: SlideDraft[]): SlideDraft[] {
  saveAgentLog('hook:post-divide:start', { slideCount: slides.length })
  
  const stats = countSlides(slides)
  
  // Cảnh báo nếu quá nhiều slide
  if (stats.warning) {
    message.warning(`Phát hiện ${stats.total} slide (>20). Hãy xem lại và gộp bớt nếu cần.`)
  }
  
  // Tự động loại bỏ slide trống hoặc bị lỗi (undefined/null)
  let cleaned = slides.filter(s => s && (s.title?.trim() || s.content?.trim()))
  if (cleaned.length < slides.length) {
    const removed = slides.length - cleaned.length
    saveAgentLog('hook:post-divide:removed-empty', { removed })
    message.info(`Đã tự động loại bỏ ${removed} slide trống.`)
  }
  
  // ⚡ NÂNG CẤP: Lọc thêm slide Transition "vỏ rỗng"
  // Slide transition chỉ có title nhưng content < 20 ký tự và items < 2 là slide rỗng
  const beforeTransitionFilter = cleaned.length
  cleaned = cleaned.filter(s => {
    const contentLength = (s.content || '').trim().length
    const itemCount = Array.isArray((s as any).items) ? (s as any).items.length : 0
    const isEmptyTransition = (s as any).type === 'transition' && contentLength < 20 && itemCount < 2
    
    if (isEmptyTransition) {
      saveAgentLog('hook:post-divide:removed-empty-transition', { title: s.title })
    }
    return !isEmptyTransition
  })
  
  if (cleaned.length < beforeTransitionFilter) {
    const removedTransitions = beforeTransitionFilter - cleaned.length
    saveAgentLog('hook:post-divide:removed-transitions', { removedTransitions })
    message.info(`Đã loại bỏ ${removedTransitions} slide chuyển tiếp không có nội dung.`)
  }
  
  saveAgentLog('hook:post-divide:done', { finalCount: cleaned.length })
  return cleaned
}

// ─────────────────────────────────────────────
// HOOK: on-slide-edit
// Chạy mỗi khi user sửa slide card
// Trigger: v-model changes trên textarea của slide
// ─────────────────────────────────────────────
export function hookOnSlideEdit(slides: SlideDraft[]) {
  // Auto-save draft vào localStorage
  try {
    localStorage.setItem('pptist_slide_draft', JSON.stringify({
      slides,
      savedAt: new Date().toISOString()
    }))
  }
  catch { /* ignore storage errors */ }
}

// ─────────────────────────────────────────────
// HOOK: post-render
// Chạy sau khi hệ thống vẽ xong slide
// Trigger: Sau khi renderAIPPT() hoàn thành
// ─────────────────────────────────────────────
export function hookPostRender(requestedCount: number, actualCount: number) {
  saveAgentLog('hook:post-render', { requestedCount, actualCount })
  
  if (actualCount !== requestedCount) {
    console.warn(`[Agent] Cảnh báo: Yêu cầu ${requestedCount} slide nhưng render ra ${actualCount} slide.`)
  }
}

// ─────────────────────────────────────────────
// HOOK: restore-draft
// Khôi phục bản nháp tự lưu
// ─────────────────────────────────────────────
export function hookRestoreDraft(): SlideDraft[] | null {
  try {
    const saved = localStorage.getItem('pptist_slide_draft')
    if (!saved) return null
    const { slides, savedAt } = JSON.parse(saved)
    saveAgentLog('hook:restore-draft', { count: slides.length, savedAt })
    return slides
  }
  catch {
    return null
  }
}
